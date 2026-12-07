import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminDashboardPage } from '../admin/AdminDashboardPage';
import { RobotDashboardPage } from '../dashboard/RobotDashboardPage';
import { AppStateProvider } from '../hooks/useAppState';
import { answerFromVerifiedKnowledge, askSmartGuide } from '../services/aiService';
import { MOCK_FAQS, MOCK_KNOWLEDGE_ITEMS } from '../services/mockData';
import { ADMIN_NAV_ITEMS, ROBOT_GREETING_EN, UNVERIFIED_FALLBACK_ANSWER } from '../utils/constants';

describe('Model 1 — KEC Smart Guide MK1 Frontend', () => {
  it('renders the blinking AI eye face with Tap to Ask and NO old movement commands', () => {
    render(
      <AppStateProvider>
        <MemoryRouter>
          <RobotDashboardPage />
        </MemoryRouter>
      </AppStateProvider>
    );

    expect(screen.getByTestId('robot-face')).toBeInTheDocument();
    expect(screen.getByText(ROBOT_GREETING_EN)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tap to Ask a Question/i })).toBeInTheDocument();

    // Old robot movement commands must NOT appear in Stage 1
    expect(screen.queryByRole('button', { name: /Move Forward/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /EMERGENCY STOP/i })).not.toBeInTheDocument();
  });

  it('searches Firebase/approved KB first and falls back to /api/ask Google AI when missing', async () => {
    const approvedReply = answerFromVerifiedKnowledge(
      'What are the capabilities of KEC Smart Guide MK1?',
      MOCK_KNOWLEDGE_ITEMS,
      MOCK_FAQS,
      'en'
    );
    expect(approvedReply.grounded).toBe(true);
    expect(approvedReply.sourceTier).toBe('FIREBASE_VERIFIED');

    const unknownReply = answerFromVerifiedKnowledge(
      'What is the secret Wi-Fi password for the principal office?',
      MOCK_KNOWLEDGE_ITEMS,
      MOCK_FAQS,
      'en'
    );
    expect(unknownReply.grounded).toBe(false);
    expect(unknownReply.answer).toBe(UNVERIFIED_FALLBACK_ANSWER);

    // Mock /api/ask response for Google AI fallback test
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          configured: true,
          sourceType: 'GOOGLE_AI_FALLBACK',
          answer: 'Kongu Engineering College is located in Perundurai, Erode.',
          sources: [{ title: 'KEC Official', url: 'https://www.kongu.ac.in' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const googleReply = await askSmartGuide(
      'Who is the current principal of Kongu Engineering College?',
      MOCK_KNOWLEDGE_ITEMS,
      MOCK_FAQS,
      'en'
    );
    expect(googleReply.sourceTier).toBe('GOOGLE_AI');
    expect(googleReply.answer).toContain('Kongu Engineering College');
    fetchSpy.mockRestore();
  });

  it('renders the streamlined user-friendly admin panel and enforces RBAC approvals', () => {
    render(
      <AppStateProvider>
        <MemoryRouter>
          <AdminDashboardPage />
        </MemoryRouter>
      </AppStateProvider>
    );

    for (const item of ADMIN_NAV_ITEMS) {
      expect(screen.getAllByText(item.label).length).toBeGreaterThan(0);
    }

    fireEvent.change(screen.getByLabelText(/Preview RBAC role/i), {
      target: { value: 'EDITOR' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Pending Approvals/i }));
    expect(screen.getByText(/Approval actions require/i)).toBeInTheDocument();

    const approveButtons = screen.getAllByRole('button', { name: /Approve & Publish/i });
    expect(approveButtons[0]).toBeDisabled();
  });
});
