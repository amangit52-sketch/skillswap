/**
 * Seed data generator for SkillSwap.
 *
 * Uses timestamps relative to `now` so that every time the demo is initialized
 * or reset, future slots stay in the future and pre-seeded test cases
 * (like a session past its start time ready for Mentor completion) always work.
 */

export const CATEGORIES = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Productivity',
];

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export const STARTING_CREDITS = 10;

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function isoOffset(now, offsetMs) {
  return new Date(now + offsetMs).toISOString();
}

export function createSeedState(now = Date.now()) {
  const members = [
    {
      id: 'm-aarav',
      name: 'Aarav Sharma',
      roleLabel: 'CS Senior • Python & Systems',
      avatarInitials: 'AS',
    },
    {
      id: 'm-maya',
      name: 'Maya Lin',
      roleLabel: 'Design Lead • Figma & CSS',
      avatarInitials: 'ML',
    },
    {
      id: 'm-kabir',
      name: 'Kabir Patel',
      roleLabel: 'Music & Pitch Coach',
      avatarInitials: 'KP',
    },
    {
      id: 'm-elena',
      name: 'Elena Rossi',
      roleLabel: 'Languages & Study Systems',
      avatarInitials: 'ER',
    },
  ];

  // 14 fictional skill offers across 5 categories and 3 skill levels.
  const offers = [
    {
      id: 'off-1',
      title: 'Python Basics & Loops',
      mentorId: 'm-aarav',
      category: 'Programming',
      level: 'Beginner',
      duration: 60,
      cost: 3,
      ratingSum: 24,
      ratingCount: 5,
      slots: [
        // Booked by Maya (BK-1003) -> 0 open slots -> displays "Fully Booked"
        {
          id: 'slot-101',
          startTime: isoOffset(now, 26 * HOUR),
          isBooked: true,
          bookingId: 'BK-1003',
        },
      ],
    },
    {
      id: 'off-2',
      title: 'Git & GitHub Branching Clinic',
      mentorId: 'm-aarav',
      category: 'Programming',
      level: 'Intermediate',
      duration: 30,
      cost: 2,
      ratingSum: 14,
      ratingCount: 3,
      slots: [
        {
          id: 'slot-201',
          startTime: isoOffset(now, 4 * HOUR),
          isBooked: false,
          bookingId: null,
        },
        {
          id: 'slot-202',
          startTime: isoOffset(now, 2 * DAY),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-3',
      title: 'Data Structures: Trees & Graphs',
      mentorId: 'm-aarav',
      category: 'Programming',
      level: 'Advanced',
      duration: 60,
      cost: 5,
      ratingSum: 20,
      ratingCount: 4,
      slots: [
        {
          id: 'slot-301',
          startTime: isoOffset(now, 1 * DAY + 3 * HOUR),
          isBooked: false,
          bookingId: null,
        },
        {
          id: 'slot-302',
          startTime: isoOffset(now, 3 * DAY),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-4',
      title: 'SQL Queries for Beginners',
      mentorId: 'm-aarav',
      category: 'Programming',
      level: 'Beginner',
      duration: 30,
      cost: 1,
      ratingSum: 9,
      ratingCount: 2,
      slots: [
        {
          id: 'slot-401',
          startTime: isoOffset(now, 6 * HOUR),
          isBooked: false,
          bookingId: null,
        },
        {
          id: 'slot-402',
          startTime: isoOffset(now, 2 * DAY + 4 * HOUR),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-5',
      title: 'Figma Wireframing Sprint',
      mentorId: 'm-maya',
      category: 'Design',
      level: 'Beginner',
      duration: 60,
      cost: 2,
      ratingSum: 19,
      ratingCount: 4,
      slots: [
        // Started 90 minutes ago so Maya can mark BK-1001 Completed right away
        {
          id: 'slot-501',
          startTime: isoOffset(now, -90 * MINUTE),
          isBooked: true,
          bookingId: 'BK-1001',
        },
        {
          id: 'slot-502',
          // Same start time as slot-202 to make overlap validation easy to test
          startTime: isoOffset(now, 2 * DAY),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-6',
      title: 'Responsive CSS Grid & Flexbox',
      mentorId: 'm-maya',
      category: 'Design',
      level: 'Intermediate',
      duration: 60,
      cost: 4,
      ratingSum: 18,
      ratingCount: 4,
      slots: [
        {
          id: 'slot-601',
          startTime: isoOffset(now, 8 * HOUR),
          isBooked: false,
          bookingId: null,
        },
        {
          id: 'slot-602',
          startTime: isoOffset(now, 4 * DAY),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-7',
      title: 'UI Typography & Color Systems',
      mentorId: 'm-maya',
      category: 'Design',
      level: 'Advanced',
      duration: 30,
      cost: 3,
      ratingSum: 15,
      ratingCount: 3,
      slots: [
        {
          id: 'slot-701',
          // Starts in 90 minutes (< 2h) with cost 3 so 50% rounded-down refund (1 cr) is easy to test
          startTime: isoOffset(now, 90 * MINUTE),
          isBooked: false,
          bookingId: null,
        },
        {
          id: 'slot-702',
          startTime: isoOffset(now, 3 * DAY + 5 * HOUR),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-8',
      title: 'Acoustic Guitar Chords',
      mentorId: 'm-kabir',
      category: 'Music',
      level: 'Beginner',
      duration: 30,
      cost: 2,
      ratingSum: 13,
      ratingCount: 3,
      slots: [
        // Starts in 75 minutes (< 2 hours) so cancelling BK-1002 tests the 50% refund rule
        {
          id: 'slot-801',
          startTime: isoOffset(now, 75 * MINUTE),
          isBooked: true,
          bookingId: 'BK-1002',
        },
        {
          id: 'slot-802',
          startTime: isoOffset(now, 2 * DAY + 2 * HOUR),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-9',
      title: 'Music Theory & Chord Progressions',
      mentorId: 'm-kabir',
      category: 'Music',
      level: 'Intermediate',
      duration: 60,
      cost: 4,
      ratingSum: 17,
      ratingCount: 4,
      slots: [
        {
          id: 'slot-901',
          startTime: isoOffset(now, 1 * DAY + 6 * HOUR),
          isBooked: false,
          bookingId: null,
        },
        {
          id: 'slot-902',
          startTime: isoOffset(now, 4 * DAY + 3 * HOUR),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-10',
      title: 'Slide Design & Pitch Storytelling',
      mentorId: 'm-kabir',
      category: 'Productivity',
      level: 'Intermediate',
      duration: 30,
      cost: 2,
      ratingSum: 14,
      ratingCount: 3,
      slots: [
        {
          id: 'slot-1001',
          startTime: isoOffset(now, 5 * HOUR),
          isBooked: false,
          bookingId: null,
        },
        {
          id: 'slot-1002',
          startTime: isoOffset(now, 3 * DAY + 2 * HOUR),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-11',
      title: 'Conversational Spanish Practice',
      mentorId: 'm-elena',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      cost: 2,
      ratingSum: 23,
      ratingCount: 5,
      slots: [
        {
          id: 'slot-1101',
          startTime: isoOffset(now, -2 * DAY),
          isBooked: true,
          bookingId: 'BK-1004',
        },
        {
          id: 'slot-1102',
          startTime: isoOffset(now, 7 * HOUR),
          isBooked: false,
          bookingId: null,
        },
        {
          id: 'slot-1103',
          startTime: isoOffset(now, 2 * DAY + 6 * HOUR),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-12',
      title: 'Italian Pronunciation & Travel Phrases',
      mentorId: 'm-elena',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      cost: 1,
      ratingSum: 10,
      ratingCount: 2,
      slots: [
        {
          id: 'slot-1201',
          startTime: isoOffset(now, 9 * HOUR),
          isBooked: false,
          bookingId: null,
        },
        {
          id: 'slot-1202',
          startTime: isoOffset(now, 5 * DAY),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-13',
      title: 'Notion Study System Setup',
      mentorId: 'm-elena',
      category: 'Productivity',
      level: 'Beginner',
      duration: 60,
      cost: 3,
      ratingSum: 13,
      ratingCount: 3,
      slots: [
        {
          id: 'slot-1301',
          startTime: isoOffset(now, 12 * HOUR),
          isBooked: false,
          bookingId: null,
        },
        {
          id: 'slot-1302',
          startTime: isoOffset(now, 4 * DAY + 1 * HOUR),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
    {
      id: 'off-14',
      title: 'Portrait Lighting & Composition',
      mentorId: 'm-elena',
      category: 'Design',
      level: 'Advanced',
      duration: 60,
      cost: 5,
      ratingSum: 18,
      ratingCount: 4,
      slots: [
        {
          id: 'slot-1401',
          startTime: isoOffset(now, 1 * DAY + 8 * HOUR),
          isBooked: false,
          bookingId: null,
        },
        {
          id: 'slot-1402',
          startTime: isoOffset(now, 5 * DAY + 4 * HOUR),
          isBooked: false,
          bookingId: null,
        },
      ],
    },
  ];

  // Pre-seeded sessions matching the booked slots above
  const sessions = [
    {
      id: 'BK-1001',
      offerId: 'off-5',
      slotId: 'slot-501',
      title: 'Figma Wireframing Sprint',
      mentorId: 'm-maya',
      learnerId: 'm-aarav',
      startTime: isoOffset(now, -90 * MINUTE),
      duration: 60,
      cost: 2,
      status: 'Booked',
      createdAt: isoOffset(now, -2 * DAY),
      cancelledAt: null,
      completedAt: null,
      rating: null,
      ratedAt: null,
    },
    {
      id: 'BK-1002',
      offerId: 'off-8',
      slotId: 'slot-801',
      title: 'Acoustic Guitar Chords',
      mentorId: 'm-kabir',
      learnerId: 'm-aarav',
      startTime: isoOffset(now, 75 * MINUTE),
      duration: 30,
      cost: 2,
      status: 'Booked',
      createdAt: isoOffset(now, -1 * DAY),
      cancelledAt: null,
      completedAt: null,
      rating: null,
      ratedAt: null,
    },
    {
      id: 'BK-1003',
      offerId: 'off-1',
      slotId: 'slot-101',
      title: 'Python Basics & Loops',
      mentorId: 'm-aarav',
      learnerId: 'm-maya',
      startTime: isoOffset(now, 26 * HOUR),
      duration: 60,
      cost: 3,
      status: 'Booked',
      createdAt: isoOffset(now, -6 * HOUR),
      cancelledAt: null,
      completedAt: null,
      rating: null,
      ratedAt: null,
    },
    {
      id: 'BK-1004',
      offerId: 'off-11',
      slotId: 'slot-1101',
      title: 'Conversational Spanish Practice',
      mentorId: 'm-elena',
      learnerId: 'm-kabir',
      startTime: isoOffset(now, -2 * DAY),
      duration: 30,
      cost: 2,
      status: 'Completed',
      createdAt: isoOffset(now, -4 * DAY),
      cancelledAt: null,
      completedAt: isoOffset(now, -2 * DAY + 40 * MINUTE),
      rating: null,
      ratedAt: null,
    },
  ];

  // Every member starts with +10 credits, and every transaction links to a sessionId.
  const ledger = [
    {
      id: 'LED-1',
      memberId: 'm-aarav',
      type: 'INITIAL',
      amount: STARTING_CREDITS,
      description: 'Starting time credits',
      sessionId: null,
      createdAt: isoOffset(now, -7 * DAY),
    },
    {
      id: 'LED-2',
      memberId: 'm-maya',
      type: 'INITIAL',
      amount: STARTING_CREDITS,
      description: 'Starting time credits',
      sessionId: null,
      createdAt: isoOffset(now, -7 * DAY),
    },
    {
      id: 'LED-3',
      memberId: 'm-kabir',
      type: 'INITIAL',
      amount: STARTING_CREDITS,
      description: 'Starting time credits',
      sessionId: null,
      createdAt: isoOffset(now, -7 * DAY),
    },
    {
      id: 'LED-4',
      memberId: 'm-elena',
      type: 'INITIAL',
      amount: STARTING_CREDITS,
      description: 'Starting time credits',
      sessionId: null,
      createdAt: isoOffset(now, -7 * DAY),
    },
    {
      id: 'LED-5',
      memberId: 'm-aarav',
      type: 'BOOKING',
      amount: -2,
      description: 'Booked: Figma Wireframing Sprint',
      sessionId: 'BK-1001',
      createdAt: isoOffset(now, -2 * DAY),
    },
    {
      id: 'LED-6',
      memberId: 'm-aarav',
      type: 'BOOKING',
      amount: -2,
      description: 'Booked: Acoustic Guitar Chords',
      sessionId: 'BK-1002',
      createdAt: isoOffset(now, -1 * DAY),
    },
    {
      id: 'LED-7',
      memberId: 'm-maya',
      type: 'BOOKING',
      amount: -3,
      description: 'Booked: Python Basics & Loops',
      sessionId: 'BK-1003',
      createdAt: isoOffset(now, -6 * HOUR),
    },
    {
      id: 'LED-8',
      memberId: 'm-kabir',
      type: 'BOOKING',
      amount: -2,
      description: 'Booked: Conversational Spanish Practice',
      sessionId: 'BK-1004',
      createdAt: isoOffset(now, -4 * DAY),
    },
    {
      id: 'LED-9',
      memberId: 'm-elena',
      type: 'EARNING',
      amount: 2,
      description: 'Mentor earning: Conversational Spanish Practice',
      sessionId: 'BK-1004',
      createdAt: isoOffset(now, -2 * DAY + 40 * MINUTE),
    },
  ];

  return {
    activeMemberId: 'm-aarav',
    nextBookingNumber: 1005,
    nextOfferNumber: 15,
    nextLedgerNumber: 10,
    members,
    offers,
    sessions,
    ledger,
  };
}
