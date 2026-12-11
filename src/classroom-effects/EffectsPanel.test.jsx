import React from 'react';
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { EffectsPanel } from './EffectsPanel.jsx';

afterEach(cleanup);

const selection = { background: 'garden', sticker: 'cat', makeup: 45 };

it('disables options with a Vietnamese explanation when effects cannot run', () => {
  render(<EffectsPanel preferences={{ selection }} effects={{ supported: false, status: 'Thiết bị không hỗ trợ.' }} />);
  expect(screen.getByLabelText('Hình nền')).toBeDisabled();
  expect(screen.getByRole('status')).toHaveTextContent('Thiết bị không hỗ trợ.');
});

it('hides face options when disallowed and keeps background selection enabled', () => {
  const update = vi.fn();
  render(<EffectsPanel preferences={{ selection, update }} effects={{ supported: true }} faceAllowed={false} />);
  expect(screen.queryByLabelText('Nhãn dán')).not.toBeInTheDocument();
  expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Hình nền')).toHaveValue('garden');
  fireEvent.change(screen.getByLabelText('Hình nền'), { target: { value: 'blur-light' } });
  expect(update).toHaveBeenCalledWith({ background: 'blur-light' });
});
