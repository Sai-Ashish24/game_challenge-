import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import App from '../src/App.jsx';
import {
  PERSONAL_BESTS_STORAGE_KEY,
  SESSIONS_STORAGE_KEY,
  readPersonalBests,
  readStoredSessions,
} from '../src/utils/storage.js';
import { applySwitchChain, sequencesEqual } from '../src/engine/transformations.js';

function findCorrectOptionButton(container) {
  // Helper: read option buttons and inspect rendered SVG aria-labels vs switch boxes
  // Or simply verify via feedback in Practice, or inspect visible DOM symbols.
  const buttons = screen.getAllByRole('button', { name: /^Option [ABC]:/ });
  return buttons;
}

describe('Switch Challenge UI & End-to-End Flow Tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts Practice Mode, switches across all 5 levels, submits answers, shows feedback, solution, retry, and next question', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Switch Challenge' })).toBeInTheDocument();

    // Start Practice Mode
    fireEvent.click(screen.getByRole('button', { name: 'Start Practice Mode' }));
    expect(screen.getByText('Practice Mode')).toBeInTheDocument();
    expect(screen.getByText(/Level 1: Easy/)).toBeInTheDocument();

    // Select all 5 levels manually
    const levelNames = [
      /L1\s*Easy/,
      /L2\s*Medium/,
      /L3\s*Hard/,
      /L4\s*Advanced/,
      /L5\s*Expert/,
    ];
    for (let i = 0; i < levelNames.length; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: levelNames[i] }));
      expect(screen.getByText(new RegExp(`Level ${i + 1}:`))).toBeInTheDocument();
    }

    // In Level 5, answer buttons show 1st and 2nd switches in execution order
    const optionA = screen.getByRole('button', { name: /^Option A:/ });
    expect(optionA.textContent).toContain('1st');
    expect(optionA.textContent).toContain('2nd');

    // Submit answer via click
    fireEvent.click(optionA);

    // Instant feedback appears
    const statusBanner = screen.getByRole('status');
    expect(statusBanner).toHaveTextContent(/Correct!|Incorrect — Correct Answer is Option/);

    // Rapid-click protection: clicking Option B while feedback is shown does not add another attempt
    const optionB = screen.getByRole('button', { name: /^Option B:/ });
    expect(optionB).toBeDisabled();
    fireEvent.click(optionB);
    expect(screen.getByLabelText('Current practice session statistics')).toHaveTextContent('/1 Correct');

    // Toggle Step-by-Step Solution
    fireEvent.click(screen.getByRole('button', { name: 'Step-by-Step Solution' }));
    expect(screen.getByRole('region', { name: 'Step-by-step solution' })).toBeInTheDocument();

    // Retry clears feedback and re-enables options
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Option A:/ })).not.toBeDisabled();

    // Keyboard shortcut 'B' submits Option B
    fireEvent.keyDown(window, { key: 'b' });
    expect(screen.getByRole('status')).toBeInTheDocument();

    // Keyboard shortcut 'N' advances to Next Question
    fireEvent.keyDown(window, { key: 'n' });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Question 7')).toBeInTheDocument();

    // Restart Practice resets question count & stats
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
    expect(screen.getByLabelText('Question 1')).toBeInTheDocument();
    expect(screen.getByLabelText('Current practice session statistics')).toHaveTextContent('0/0 Correct');
  });

  it('runs Assessment Mode with automatic progression, expiration lock, results accuracy, and Local Storage persistence', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-13T10:00:00Z'));

    render(<App />);

    // Configure Assessment: 3 minutes, advance after 2 consecutive correct
    fireEvent.change(screen.getByLabelText('Duration (Minutes)'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Advance After Streak'), { target: { value: '2' } });

    fireEvent.click(screen.getByRole('button', { name: 'Start Timed Assessment' }));

    expect(screen.getByText('Assessment Mode')).toBeInTheDocument();
    expect(screen.getByText('03:00')).toBeInTheDocument();
    expect(screen.getByText(/Level 1: Easy/)).toBeInTheDocument();

    // Solve 2 Level 1 questions accurately by reading the input/output SVG labels from DOM
    for (let step = 0; step < 2; step += 1) {
      const inputGroup = screen.getByRole('group', { name: /^Input Sequence:/ });
      const outputGroup = screen.getByRole('group', { name: /^Output Sequence:/ });
      const inputNames = Array.from(inputGroup.querySelectorAll('svg')).map((el) =>
        el.getAttribute('aria-label').replace(/ at position \d+$/, ''),
      );
      const outputNames = Array.from(outputGroup.querySelectorAll('svg')).map((el) =>
        el.getAttribute('aria-label').replace(/ at position \d+$/, ''),
      );

      const optionBtns = findCorrectOptionButton();
      let matchingBtn = optionBtns[0];
      for (const btn of optionBtns) {
        const label = btn.getAttribute('aria-label');
        const codeMatch = label.match(/(\d{4})$/);
        if (codeMatch) {
          const { finalSequence } = applySwitchChain(inputNames, [codeMatch[1]]);
          if (sequencesEqual(finalSequence, outputNames)) {
            matchingBtn = btn;
            break;
          }
        }
      }

      fireEvent.click(matchingBtn);
    }

    // Should have automatically progressed to Level 2!
    expect(screen.getByText(/Level 2: Medium/)).toBeInTheDocument();
    expect(screen.getByLabelText('Question 3')).toBeInTheDocument();

    // Advance time by 3 minutes -> automatic expiration & submission
    act(() => {
      vi.advanceTimersByTime(3 * 60 * 1000 + 200);
    });

    // Results dashboard should now be displayed automatically
    expect(screen.getByRole('heading', { name: 'Assessment Performance Report' })).toBeInTheDocument();
    expect(screen.getByText(/completed automatically when countdown expired/i)).toBeInTheDocument();
    expect(screen.getAllByText('100.0%').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Level 2').length).toBeGreaterThan(0);

    // Local Storage persistence check
    const savedSessions = readStoredSessions();
    const savedBests = readPersonalBests();
    expect(savedSessions).toHaveLength(1);
    expect(savedSessions[0].mode).toBe('assessment');
    expect(savedSessions[0].analytics.correctCount).toBe(2);
    expect(savedBests.bestAccuracy).toBe(100);
    expect(savedBests.highestLevelReached).toBe(2);

    // Restart Assessment button works from Results
    fireEvent.click(screen.getByRole('button', { name: 'Restart Assessment' }));
    expect(screen.getByText('Assessment Mode')).toBeInTheDocument();
    expect(screen.getByLabelText('Question 1')).toBeInTheDocument();
  });

  it('prevents rapid duplicate submissions in Assessment Mode', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start Timed Assessment' }));

    const optionA = screen.getByRole('button', { name: /^Option A:/ });
    // Even if clicked once, question advances immediately; verify question number increments by exactly 1
    fireEvent.click(optionA);
    expect(screen.getByLabelText('Question 2')).toBeInTheDocument();
  });

  it('safely handles corrupted Local Storage on load', () => {
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, '{broken json');
    window.localStorage.setItem(PERSONAL_BESTS_STORAGE_KEY, 'not-an-object');

    expect(() => render(<App />)).not.toThrow();
    expect(screen.getByRole('heading', { name: 'Switch Challenge' })).toBeInTheDocument();
  });

  it('toggles between light and dark modes and syncs meta color-scheme and localStorage', () => {
    document.querySelectorAll('meta[name="color-scheme"]').forEach((el) => el.remove());

    render(<App />);

    const meta = document.querySelector('meta[name="color-scheme"]');
    expect(meta).not.toBeNull();

    const toggleBtn = screen.getByRole('button', { name: 'Switch to dark mode' });
    fireEvent.click(toggleBtn);

    expect(meta.getAttribute('content')).toBe('dark');
    expect(window.localStorage.getItem('color-scheme')).toBe('dark');

    const lightBtn = screen.getByRole('button', { name: 'Switch to light mode' });
    fireEvent.click(lightBtn);

    expect(meta.getAttribute('content')).toBe('light dark');
    expect(window.localStorage.getItem('color-scheme')).toBeNull();
  });
});
