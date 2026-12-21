// @vitest-environment jsdom
import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Track } from 'livekit-client'
import { useClassroomSocket } from '../../../hooks/useClassroomSocket.js'
import { createRealtimeSocket } from '../../../services/realtime.js'
import { ClassroomStage } from '../ClassroomStage.jsx'

globalThis.React = React
vi.mock('../../../services/realtime.js', () => ({ createRealtimeSocket: vi.fn() }))
vi.mock('@livekit/components-react', () => ({
  useSpeakingParticipants: () => [],
  FocusLayout: () => <video />,
  ParticipantTile: () => null,
}))
const tracks = [{ source: Track.Source.ScreenShare, participant: { identity: 'teacher' }, publication: { trackSid: 'TR_1', track: {} } }]
const scheduleId = 'lesson'
const surface = 'share:TR_1'
let handlers, socket, props
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('PointerEvent', MouseEvent)
  handlers = {}
  socket = {
    connected: true, classroomReady: true, emit: vi.fn(),
    on: (name, fn) => { handlers[name] = fn },
    off: name => { delete handlers[name] },
  }
  props = { tracks, hostIdentity: 'teacher', connected: true, canWrite: false, socket, scheduleId }
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
function resize() {
  const video = document.querySelector('video')
  Object.defineProperties(video, { videoWidth: { value: 1920 }, videoHeight: { value: 1080 } })
  video.getBoundingClientRect = () => ({ width: 1000, height: 1000, left: 0, top: 0 })
  fireEvent.resize(video)
  const svg = screen.getByLabelText('Lớp chú thích')
  svg.getBoundingClientRect = () => ({ width: 1000, height: 562.5, left: 0, top: 218.75 })
  return svg
}

it('renders a live peer stroke while disabled, keeps it in lesson mode and clears on stop', () => {
  const view = render(<ClassroomStage {...props} />)
  const svg = resize()
  expect(svg.style.top).toBe('218.75px')
  act(() => {
    handlers['annotation:stroke']({ scheduleId, data: {
      surface, id: 'peer', color: '#ff0000', width: 24, tool: 'pen', points: [[1, 2], [3, 4]], seq: 0, done: false,
    } })
    vi.advanceTimersByTime(20)
  })
  expect(svg.querySelector('polyline').getAttribute('points')).toBe('1,2 3,4')
  view.rerender(<ClassroomStage {...props} compact />)
  expect(socket.emit.mock.calls).toEqual([['annotation:snapshot-request', { scheduleId }]])
  view.rerender(<ClassroomStage {...props} />)
  expect(resize().querySelector('polyline')).toBeTruthy()
  view.rerender(<ClassroomStage {...props} tracks={[]} />)
  expect(socket.emit).toHaveBeenCalledTimes(1)
  expect(handlers['annotation:stroke']).toBeUndefined()
  expect(screen.queryByText('Chú thích')).toBeNull()
})

it('cancels pending points on revocation and never exposes teacher actions', () => {
  const view = render(<ClassroomStage {...props} />)
  const svg = resize()
  expect(screen.queryByText('Chú thích')).toBeNull()
  view.rerender(<ClassroomStage {...props} canWrite />)
  fireEvent.click(screen.getByText('Chú thích'))
  fireEvent.keyDown(window, { key: 'h' })
  fireEvent.pointerDown(svg, { clientX: 100, clientY: 300 })
  fireEvent.pointerMove(svg, { clientX: 120, clientY: 310 })
  act(() => vi.advanceTimersByTime(100))
  expect(socket.emit).toHaveBeenCalledWith('annotation:stroke', { scheduleId, data: expect.objectContaining({
    surface, tool: 'highlighter', seq: 0, done: false, points: [[1000, 813], [1200, 913]],
  }) })
  expect(screen.queryByRole('button', { name: /Tẩy|Hoàn tác|Xoá|Xóa/i })).toBeNull()
  fireEvent.keyDown(window, { key: 'z', metaKey: true })
  fireEvent.keyDown(window, { key: 'C' })
  fireEvent.pointerMove(svg, { clientX: 160, clientY: 350 })
  view.rerender(<ClassroomStage {...props} />)
  fireEvent.pointerUp(svg)
  act(() => vi.advanceTimersByTime(500))
  expect(screen.queryByText('Chú thích')).toBeNull()
  expect(svg.querySelector('polyline').getAttribute('points')).toBe('1000,813 1200,913')
  expect(socket.emit.mock.calls.map(([name]) => name)).toEqual(['annotation:snapshot-request', 'annotation:stroke'])
  view.rerender(<ClassroomStage {...props} canWrite />)
  expect(screen.getByText('Chú thích').getAttribute('aria-pressed')).toBe('false')
})

it('requests a snapshot after join and rejoin, only for the teacher publication', () => {
  const student = { ...tracks[0], participant: { identity: 'student' } }
  const view = render(<ClassroomStage {...props} tracks={[student]} canWrite />)
  expect(screen.queryByText('Chú thích')).toBeNull()
  view.rerender(<ClassroomStage {...props} connected={false} />)
  expect(socket.emit).not.toHaveBeenCalled()
  view.rerender(<ClassroomStage {...props} />)
  const svg = resize()
  act(() => {
    handlers['annotation:snapshot']({ scheduleId, data: { [surface]: [{
      surface, id: 'old', color: '#ff0000', width: 24, tool: 'pen', points: [[1, 2]], seq: 0, done: true,
    }] } })
    vi.advanceTimersByTime(20)
  })
  expect(svg.querySelector('circle')).toBeTruthy()
  view.rerender(<ClassroomStage {...props} connected={false} />)
  view.rerender(<ClassroomStage {...props} />)
  expect(socket.emit.mock.calls).toEqual(Array(2).fill(['annotation:snapshot-request', { scheduleId }]))
  expect(resize().querySelector('circle')).toBeNull()
})

it('uses join permissions and only applies permission changes addressed to this student', () => {
  socket.timeout = () => socket
  socket.disconnect = vi.fn()
  createRealtimeSocket.mockReturnValue(socket)
  function Room() {
    const [permissions, setPermissions] = React.useState({})
    const { socket: client, connected } = useClassroomSocket({
      scheduleId, identity: 'student', onPermissionChanged: setPermissions,
    })
    return <ClassroomStage {...props} socket={client} connected={connected} canWrite={permissions.canWriteBoard} />
  }
  render(<Room />)
  const ack = socket.emit.mock.calls.find(([name]) => name === 'classroom:join')[2]
  act(() => ack(null, { scheduleId, permissions: { canWriteBoard: false, canControlBoard: true } }))
  const change = (identity, canWriteBoard) => act(() => handlers['classroom:permission-changed']({
    scheduleId, identity, permissions: { canWriteBoard, canControlBoard: true },
  }))
  change('other', true)
  expect(screen.queryByText('Chú thích')).toBeNull()
  change('student', true)
  fireEvent.click(screen.getByText('Chú thích'))
  const svg = resize()
  fireEvent.pointerDown(svg, { clientX: 100, clientY: 300 })
  change('student', false)
  act(() => vi.advanceTimersByTime(200))
  expect(screen.queryByText('Chú thích')).toBeNull()
  expect(svg.querySelector('circle')).toBeNull()
  expect(socket.emit).not.toHaveBeenCalledWith('annotation:stroke', expect.anything())
})
