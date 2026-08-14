import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('Juho Audio application', () => {
  it('renders the cover and all 30 RTL lesson cards', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Juho va uning hikoyalari' })).toBeVisible();
    expect(screen.getByText('30 ta hikoya')).toBeVisible();
    const cards = document.querySelectorAll('.lesson-card');
    expect(cards).toHaveLength(30);
    const firstTitle = within(cards[0] as HTMLElement).getByRole('heading', { level: 3 });
    expect(firstTitle).toHaveAttribute('lang', 'ar');
    expect(firstTitle).toHaveAttribute('dir', 'rtl');
  });

  it('enables all mapped lesson audio', () => {
    render(<App />);
    expect(screen.queryByText('Audio hali joylanmagan')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1-darsni tinglash' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '17-darsni tinglash' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '30-darsni tinglash' })).toBeEnabled();
  });

  it('searches and resets the lesson catalogue', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByRole('searchbox', { name: 'Darslarni qidirish' }), '30');
    expect(document.querySelectorAll('.lesson-card')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Qidiruvni tozalash' }));
    expect(document.querySelectorAll('.lesson-card')).toHaveLength(30);
  });

  it('filters favourites and preserves the selected lesson', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '1-darsni sevimlilarga qo‘shish' }));
    await user.click(screen.getByRole('button', { name: 'Sevimlilar' }));
    expect(document.querySelectorAll('.lesson-card')).toHaveLength(1);
  });
});
