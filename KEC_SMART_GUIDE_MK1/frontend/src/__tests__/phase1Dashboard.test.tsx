import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminDashboardPage } from '../admin/AdminDashboardPage';
import { RobotDashboardPage } from '../dashboard/RobotDashboardPage';
import { AppStateProvider } from '../hooks/useAppState';
import {
  answerFromVerifiedKnowledge,
  askSmartGuide,
  detectQuestionLanguage,
} from '../services/aiService';
import { MOCK_FAQS, MOCK_KNOWLEDGE_ITEMS } from '../services/mockData';
import { ADMIN_NAV_ITEMS, ROBOT_GREETING_EN, UNVERIFIED_FALLBACK_ANSWER } from '../utils/constants';
import { ConversationMessage } from '../utils/types';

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

    expect(screen.queryByRole('button', { name: /Move Forward/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /EMERGENCY STOP/i })).not.toBeInTheDocument();
  });

  it('answers KEC questions concisely without extra unrelated facts (Principal typo, Library, ECE HoD)', () => {
    const principalReply = answerFromVerifiedKnowledge(
      'princple of our collage',
      MOCK_KNOWLEDGE_ITEMS,
      MOCK_FAQS,
      'en'
    );
    expect(principalReply.grounded).toBe(true);
    expect(principalReply.sourceTier).toBe('FIREBASE_VERIFIED');
    expect(principalReply.answer).toContain('Dr. R. Parameshwaran');
    expect(principalReply.answer).not.toContain('Correspondent');
    expect(principalReply.answer).not.toContain('Meeradevi');

    const libraryReply = answerFromVerifiedKnowledge(
      'What are the library timings?',
      MOCK_KNOWLEDGE_ITEMS,
      MOCK_FAQS,
      'en'
    );
    expect(libraryReply.grounded).toBe(true);
    expect(libraryReply.answer).toContain('8:00 AM to 8:00 PM');

    const eceReply = answerFromVerifiedKnowledge(
      'Who is the HOD of ECE?',
      MOCK_KNOWLEDGE_ITEMS,
      MOCK_FAQS,
      'en'
    );
    expect(eceReply.grounded).toBe(true);
    expect(eceReply.answer).toContain('Dr. T. Meeradevi');
    expect(eceReply.answer).not.toContain('Malliga');
  });

  it('falls back to /api/ask with conversation history for non-KB questions and follow-ups', async () => {
    const unknownReply = answerFromVerifiedKnowledge(
      'What is the distance from Earth to Mars?',
      MOCK_KNOWLEDGE_ITEMS,
      MOCK_FAQS,
      'en'
    );
    expect(unknownReply.grounded).toBe(false);
    expect(unknownReply.answer).toBe(UNVERIFIED_FALLBACK_ANSWER);

    const history: ConversationMessage[] = [
      {
        id: 'turn-1',
        question: 'explain me about superconductance',
        answer: 'Superconductivity is a state of zero electrical resistance below critical temperature.',
        language: 'en',
        grounded: true,
        fallbackUsed: true,
        sourceTier: 'GOOGLE_AI',
        sources: [],
        timestamp: new Date().toISOString(),
      },
    ];

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          configured: true,
          responseLanguage: 'ta',
          sourceType: 'GOOGLE_AI_FALLBACK',
          answer: 'மீக்கடத்துத்திறன் என்பது குறைந்த வெப்பநிலையில் மின் எதிர்ப்பு சுழியாக மாறும் நிலை.',
          sources: [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    expect(detectQuestionLanguage('explain this in detail in tamil')).toBe('ta');

    const followUpReply = await askSmartGuide(
      'explain this in detail in tamil',
      MOCK_KNOWLEDGE_ITEMS,
      MOCK_FAQS,
      'en',
      history
    );

    const requestBody = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    expect(requestBody.language).toBe('ta');
    expect(requestBody.history).toHaveLength(1);
    expect(requestBody.history[0].question).toBe('explain me about superconductance');
    expect(followUpReply.language).toBe('ta');
    expect(followUpReply.sourceTier).toBe('GOOGLE_AI');
    fetchSpy.mockRestore();

    // Verify Google/AI (/api/ask) is called FIRST even for college questions, and local DB is last-option fallback
    const routeFetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          configured: true,
          responseLanguage: 'en',
          sourceType: 'GOOGLE_AI_FALLBACK',
          answer: 'Head along Perundurai Railway Station Road (~3 km from Perundurai Bus Stand).',
          sources: [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    const routeReply = await askSmartGuide(
      'way to collage from perundurai',
      MOCK_KNOWLEDGE_ITEMS,
      MOCK_FAQS,
      'en',
      []
    );
    expect(routeFetchSpy).toHaveBeenCalledTimes(1);
    expect(routeReply.sourceTier).toBe('GOOGLE_AI');
    expect(routeReply.answer).toContain('Perundurai Railway Station Road');
    routeFetchSpy.mockRestore();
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
