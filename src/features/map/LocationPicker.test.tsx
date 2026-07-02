import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LocationPicker from './LocationPicker';

describe('LocationPicker', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          features: [{ place_name: 'Treptower Park, Berlin', center: [13.45, 52.5] }],
        }),
      })
    );
  });

  it('searches and lists results, then reports the selection on click', async () => {
    const onChange = vi.fn();
    render(<LocationPicker value={null} onChange={onChange} />);

    await userEvent.type(screen.getByLabelText('Ort suchen'), 'Treptower Park');
    await userEvent.click(screen.getByText('Suchen'));

    const result = await screen.findByText('Treptower Park, Berlin');
    await userEvent.click(result);

    expect(onChange).toHaveBeenCalledWith({
      text: 'Treptower Park, Berlin',
      lat: 52.5,
      lng: 13.45,
    });
  });

  it('disables the search button until a query is entered', () => {
    render(<LocationPicker value={null} onChange={vi.fn()} />);
    expect(screen.getByText('Suchen')).toBeDisabled();
  });
});
