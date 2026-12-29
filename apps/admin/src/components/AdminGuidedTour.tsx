'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Compass, ChevronRight, ChevronLeft, X, CheckCircle2, Info } from 'lucide-react';

interface TourStep {
  title: string;
  route: string;
  description: string;
  tip: string;
}

const ADMIN_TOUR_STEPS: TourStep[] = [
  {
    title: 'Welcome to the TNM Super Admin Portal',
    route: '/dashboard',
    description:
      'Your command center for Taleemat-e-Naqshbandiya (TNM). Monitor total members, pending approvals, daily Zikr & Muraqabah submissions, and Stage 1–35 distribution in real time.',
    tip: 'Use the Active Application dropdown in the sidebar whenever you manage additional programmes like Meditation 1–4.',
  },
  {
    title: 'Registration Approval Queue',
    route: '/dashboard/registrations',
    description:
      'Every new mobile member starts as Pending. Review their profile, add optional administrator remarks, and click Approve or Reject. Approving automatically assigns Stage 1 and notifies the member.',
    tip: 'Rejected members see your remarks on their status screen; suspended members are blocked from practice.',
  },
  {
    title: 'Searchable Member Management',
    route: '/dashboard/members',
    description:
      'Search members by name, email, member code, or mobile number. Assign or update a member’s current Stage (1–35) or Sabaq directly, or suspend/reactivate accounts.',
    tip: 'All changes are written automatically to the immutable Audit Logs.',
  },
  {
    title: 'Zikr & Muraqabah Practice Targets',
    route: '/dashboard/practice',
    description:
      'Define locked daily Zikr quantities and Muraqabah durations. Members cannot alter targets you configure here. You can also approve 48-hour late submission exceptions.',
    tip: 'Submissions are validated against the PostgreSQL server clock so device-time tampering is impossible.',
  },
  {
    title: 'Sabaq & Stages (1–35) Progression',
    route: '/dashboard/progression',
    description:
      'Create authorised Sabaq lessons, configure all 35 Stages, and review member upgrade requests. Active Sabaq and Stage never switch until an authorised administrator approves.',
    tip: 'Always add clear remarks so members understand their progression decision.',
  },
  {
    title: 'Spiritual Learning Library CMS',
    route: '/dashboard/cms',
    description:
      'Author and publish Shajrah Tayyibah, Bayans & YouTube Lectures, English/Urdu PDF Books, Daily Spiritual Wisdom, and Announcements—without needing a developer.',
    tip: 'Toggle "Show Live Preview" to inspect how English and Urdu RTL content appears to mobile members before publishing.',
  },
  {
    title: 'Zoom Meetings & Schedules',
    route: '/dashboard/meetings',
    description:
      'Publish administrator-provided Zoom links for all approved members, a specific Stage, or selected individuals. Configure fixed member practice windows and independent admin working hours under Schedules.',
    tip: 'Changing member timings never modifies admin working schedules.',
  },
  {
    title: 'Reports, PDF/Excel Exports & Security',
    route: '/dashboard/reports',
    description:
      'Filter Zikr, Muraqabah, and Late Submission reports by date range and export formatted PDF or Excel (.xlsx) files in one click. Manage custom admin roles under Admins & RBAC and review every action in Audit Logs.',
    tip: 'You can replay this guided tour anytime by clicking "Guided Tour" in the top bar.',
  },
];

const STORAGE_KEY = 'tnm_admin_tour_completed_v1';

export function AdminGuidedTour({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (open) setStepIndex(0);
  }, [open]);

  if (!open) return null;

  const step = ADMIN_TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === ADMIN_TOUR_STEPS.length - 1;

  function finish() {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, 'true');
    }
    onClose();
  }

  function goToStep(nextIdx: number) {
    setStepIndex(nextIdx);
    const targetRoute = ADMIN_TOUR_STEPS[nextIdx]?.route;
    if (targetRoute) {
      router.push(targetRoute);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-lg rounded-3xl border border-[#D6A326]/50 bg-[#FFFDF5] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#005522] text-[#F4D77A]">
              <Compass className="h-5 w-5" />
            </span>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#D6A326]">
                Interactive Walkthrough · Step {stepIndex + 1} of {ADMIN_TOUR_STEPS.length}
              </div>
              <h3 className="font-serif text-lg font-bold text-[#18251D]">{step.title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={finish}
            aria-label="Close guided tour"
            className="rounded-lg p-1 text-[#68756C] hover:bg-[#E8F4E9] hover:text-[#18251D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-[#E8F4E9] overflow-hidden mb-4">
          <div
            className="h-full bg-[#005522] transition-all duration-300"
            style={{ width: `${((stepIndex + 1) / ADMIN_TOUR_STEPS.length) * 100}%` }}
          />
        </div>

        <p className="text-sm text-[#18251D] leading-relaxed mb-4">{step.description}</p>

        <div className="rounded-xl border border-[#005522]/20 bg-[#E8F4E9]/70 p-3.5 mb-5 flex items-start gap-2.5">
          <Info className="h-4 w-4 text-[#005522] shrink-0 mt-0.5" />
          <p className="text-xs text-[#18251D] leading-relaxed">
            <strong>Pro Tip:</strong> {step.tip}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={finish}
            className="text-xs font-semibold text-[#68756C] hover:text-[#18251D]"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => goToStep(stepIndex - 1)}
                className="tnm-btn-outline text-xs px-3 py-2"
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </button>
            )}
            {isLast ? (
              <button type="button" onClick={finish} className="tnm-btn-primary text-xs px-4 py-2">
                <CheckCircle2 className="h-4 w-4" /> Finish Tour
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goToStep(stepIndex + 1)}
                className="tnm-btn-primary text-xs px-4 py-2"
              >
                Next Step <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function shouldAutoStartAdminTour(): boolean {
  if (typeof window === 'undefined') return false;
  return !localStorage.getItem(STORAGE_KEY);
}
