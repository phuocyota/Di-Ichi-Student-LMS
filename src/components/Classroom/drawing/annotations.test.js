import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createAnnotations } from './annotations.js'
import { containRect, normalizePoint } from './geometry.js'

const surface = 'share:TR_1'
const scheduleId = 'lesson'
const style = { tool: 'pen', color: '#ef4444', width: 32 }
const segment = { ...style, surface, id: 'remote', points: [[1, 2]], seq: 0, done: false }
let socket, session, handlers
beforeEach(() => {
  vi.useFakeTimers()
  handlers = {}
  socket = {
    connected: true, classroomReady: true, emit: vi.fn(), off: vi.fn(),
    on: (name, fn) => { handlers[name] = fn },
  }
  session = createAnnotations(socket, scheduleId, surface, vi.fn())
  socket.emit.mockClear()
})
afterEach(() => {
  session.dispose()
  vi.useRealTimers()
})
const receive = data => handlers['annotation:stroke']({ scheduleId, data })

it.each([[1920, 1080], [1366, 768], [500, 900], [2000, 500]])('contain %ix%i keeps video-relative integers', (w, h) => {
  const rect = containRect(w, h, 1920, 1080)
  expect(normalizePoint(rect, w / 2, h / 2)).toEqual([5000, 2813])
  expect(normalizePoint(rect, -10, -10)).toEqual([0, 0])
  expect(normalizePoint(rect, w + 10, h + 10)).toEqual([10000, 5625])
  expect(rect.width / rect.height).toBeCloseTo(16 / 9)
  expect(containRect(w, h, 0, 0)).toBeNull()
})

it('sends only new points at 100 ms and terminates a stationary pen', () => {
  session.start(style, [1, 2])
  session.move([1, 2])
  session.move([3, 4])
  vi.advanceTimersByTime(99)
  expect(socket.emit).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  session.move([5, 6])
  vi.advanceTimersByTime(100)
  session.finish()
  vi.advanceTimersByTime(100)
  const id = session.strokes()[0].id
  expect(socket.emit.mock.calls.map(([event, payload]) => [event, payload.scheduleId, payload.data])).toEqual(
    [[[1, 2], [3, 4]], [[5, 6]], []].map((points, seq) =>
      ['annotation:stroke', scheduleId, { ...style, surface, id, points, seq, done: seq === 2 }]))
})

it('limits long strokes and packet sizes', () => {
  session.start(style, [0, 0])
  for (let i = 1; i < 2500; i++) session.move([i, i * 2])
  vi.advanceTimersByTime(1000)
  expect(session.strokes()[0].points).toHaveLength(2000)
  expect(socket.emit.mock.calls.every(call => JSON.stringify(call).length < 8000)).toBe(true)
  expect(socket.emit.mock.lastCall[1].data.done).toBe(true)
})

it('merges out-of-order deltas once, ignores other surfaces and malformed events', () => {
  receive({ ...segment, surface: 'share:TR_2' })
  receive({ ...segment, points: [[0.5, 1]] })
  expect(session.strokes()).toHaveLength(0)
  receive(segment)
  expect(session.strokes()[0].done).toBe(false)
  receive({ ...segment, seq: 2, done: true, points: [[5, 6]] })
  receive({ ...segment, seq: 1, points: [[3, 4]] })
  receive(segment)
  expect(session.strokes()[0]).toMatchObject({ seq: 2, done: true, points: [[1, 2], [3, 4], [5, 6]] })
})

it('bounds the surface snapshot and frees capacity on clear', () => {
  const points = Array.from({ length: 2000 }, () => [10000, 5625])
  for (let i = 0; i < 15; i++) receive({ ...segment, id: String(i), points, done: true })
  expect(session.isFull()).toBe(true)
  handlers['annotation:clear']({ scheduleId, data: {} })
  expect(session.isFull()).toBe(false)
  session.start(style, [0, 0])
  expect(session.strokes()).toHaveLength(1)
})

const snapshot = strokes => handlers['annotation:snapshot']({ scheduleId, data: { [surface]: strokes } })
const erase = ids => handlers['annotation:erase']({ scheduleId, data: { surface, ids } })

it('merges a snapshot prefix with newer live segments without duplicating late packets', () => {
  receive({ ...segment, seq: 3, points: [[7, 8]], done: true })
  receive({ ...segment, seq: 1, points: [[3, 4]] })
  snapshot([{ ...segment, seq: 1, points: [[1, 2], [3, 4]] }])
  receive(segment)
  receive({ ...segment, seq: 2, points: [[5, 6]] })
  expect(session.strokes()).toMatchObject([{
    seq: 3, done: true, points: [[1, 2], [3, 4], [5, 6], [7, 8]],
  }])
})

it('honours erasure before snapshot and ignores other rooms and surfaces', () => {
  erase(['gone'])
  snapshot([{ ...segment, id: 'gone' }, segment])
  receive({ ...segment, id: 'gone', seq: 1 })
  handlers['annotation:clear']({ scheduleId: 'other', data: {} })
  handlers['annotation:clear']({ scheduleId, data: { surface: 'share:other' } })
  expect(session.strokes()).toEqual([segment])
  receive({ ...segment, id: 'keep' })
  erase([segment.id])
  expect(session.strokes().map(item => item.id)).toEqual(['keep'])
})

it('drops pending batches and stale snapshots on clear, and stops sending after disposal', () => {
  session.start(style, [1, 2])
  handlers['annotation:clear']({ scheduleId, data: { surface } })
  snapshot([segment])
  expect(session.strokes()).toEqual([])
  vi.advanceTimersByTime(200)
  session.start(style, [3, 4])
  session.dispose()
  vi.advanceTimersByTime(200)
  expect(socket.emit).not.toHaveBeenCalled()
})
