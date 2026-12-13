import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import App from '../src/App.jsx';
import { readStoredSessions } from '../src/utils/storage.js';
import {
  readInductivePersonalBests,
  readInductiveSessions,
} from '../src/inductive/utils/inductiveStorage.js';

describe('Inductive Logical Thinking Challenge UI & Integration Tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('navigates to Inductive Practice with Easy/Hard levels, enforces 2-selection rules, and shows explanations', () => {
    render(<App />);

    // Switch to Inductive Challenge tab
    fireEvent.click(screen.getByRole('tab', { name: 'Inductive Challenge' }));
    expect(screen.getByRole('heading', { name: 'Inductive Logical Thinking' })).toBeInTheDocument();

    // Start Practice Mode
    fireEvent.click(screen.getByRole('button', { name: 'Start Inductive Practice' }));
    expect(screen.getByText('Practice Mode')).toBeInTheDocument();
    expect(screen.getByText(/Level 1: Easy/)).toBeInTheDocument();

    // Only L1 Easy and L2 Hard exist
    expect(screen.getByRole('button', { name: /L1\s*Easy/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /L2\s*Hard/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /L3/ })).not.toBeInTheDocument();

    const candA = screen.getByRole('button', { name: /^Candidate A/ });
    const candB = screen.getByRole('button', { name: /^Candidate B/ });
    const candC = screen.getByRole('button', { name: /^Candidate C/ });
    const candD = screen.getByRole('button', { name: /^Candidate D/ });

    const submitBtn = screen.getByRole('button', { name: 'Submit Answer' });
    expect(submitBtn).toBeDisabled();

    // Select A (1/2) and deselect A (0/2)
    fireEvent.click(candA);
    expect(screen.getByText('1/2')).toBeInTheDocument();
    fireEvent.click(candA);
    expect(screen.getByText('0/2')).toBeInTheDocument();

    // Select A and B (2/2) -> C & D disabled
    fireEvent.click(candA);
    fireEvent.click(candB);
    expect(screen.getByText('2/2')).toBeInTheDocument();
    expect(candC).toBeDisabled();
    expect(candD).toBeDisabled();

    // Submit Easy answer and open explanation
    fireEvent.click(submitBtn);
    expect(screen.getByRole('status')).toHaveTextContent(/Correct!|Partially Correct|Incorrect/);
    fireEvent.click(screen.getByRole('button', { name: 'Show Explanation' }));
    expect(screen.getByRole('region', { name: 'Inductive puzzle explanation' })).toBeInTheDocument();
    expect(screen.getByText(/Why the Correct Matrices Match:/)).toBeInTheDocument();
    expect(screen.getByText(/Why the Other Candidates Fail:/)).toBeInTheDocument();

    // Switch to L2 Hard (Approach 2: Frequency)
    fireEvent.click(screen.getByRole('button', { name: /L2\s*Hard/ }));
    expect(screen.getByText(/Level 2: Hard/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'a' });
    fireEvent.keyDown(window, { key: 'c' });
    expect(screen.getByText('2/2')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByRole('status')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Show Explanation' }));
    expect(screen.getByRole('region', { name: 'Symbol frequency comparison' })).toBeInTheDocument();

    // Restart Practice resets stats
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
    expect(screen.getByLabelText('Question 1')).toBeInTheDocument();
    expect(screen.getByLabelText('Current inductive practice statistics')).toHaveTextContent('0/0 Full');
  });

  it('runs Inductive Assessment with timer expiration, isolated Local Storage, and Analytics Dashboard', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-13T12:00:00Z'));

    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Inductive Challenge' }));
    fireEvent.change(screen.getByLabelText('Duration (Minutes)'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start Inductive Assessment' }));

    expect(screen.getByText('Assessment Mode')).toBeInTheDocument();
    expect(screen.getByText('03:00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Candidate A/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Candidate B/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit Answer' }));

    expect(screen.getByLabelText('Question 2')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3 * 60 * 1000 + 200);
    });

    expect(
      screen.getByRole('heading', { name: 'Inductive Challenge Assessment Report' }),
    ).toBeInTheDocument();

    expect(readInductiveSessions()).toHaveLength(1);
    expect(readInductivePersonalBests().totalQuestionsAttempted).toBe(1);
    expect(readStoredSessions()).toHaveLength(0);
  });
});
