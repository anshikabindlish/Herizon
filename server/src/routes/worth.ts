import { Router } from 'express';
import { z } from 'zod';
import { generateJson } from '../lib/gemini.js';
import { Activities, send, badRequest, asyncRoute } from '../lib/common.js';

export const worth = Router();

const DnaRequest = z
  .object({ experienceText: z.string().trim().max(8000).default(''), breakActivities: Activities })
  .refine((d) => d.experienceText || d.breakActivities.length, 'Provide experienceText and/or breakActivities');

const DnaResponse = z.object({
  careerSkills: z.array(z.string().min(1)).max(12),
  breakSkills: z.array(z.object({ skill: z.string().min(1), sourceActivity: z.string().min(1) })).max(12),
});
type DnaResponse = z.infer<typeof DnaResponse>;

const BREAK_SKILL_MAP: [RegExp, string][] = [
  [/car(e|ing)|child|parent|kid|baby|elder|family/i, 'Prioritisation under pressure'],
  [/volunteer|community|charity|pta|school/i, 'Stakeholder coordination'],
  [/course|study|learn|certif|degree|class/i, 'Self-directed learning'],
  [/budget|financ|money|household/i, 'Budget management'],
  [/health|recover|illness|therapy/i, 'Resilience'],
  [/travel|move|reloc/i, 'Adaptability'],
  [/business|freelanc|side|etsy|shop/i, 'Entrepreneurial initiative'],
  [/event|organis|organiz|plan/i, 'Project planning'],
];

function mockDna(experienceText: string, acts: string[]): DnaResponse {
  const careerSkills = ['Communication', 'Problem solving', 'Collaboration'].filter(() => experienceText.length > 0);
  const breakSkills = acts.map((a) => ({
    skill: BREAK_SKILL_MAP.find(([re]) => re.test(a))?.[1] ?? 'Initiative and follow-through',
    sourceActivity: a,
  }));
  return { careerSkills, breakSkills };
}

worth.post(
  '/dna',
  asyncRoute(async (req, res) => {
    const parsed = DnaRequest.safeParse(req.body);
    if (!parsed.success) return badRequest(res, parsed.error);
    const { experienceText, breakActivities } = parsed.data;

    const result = await generateJson({
      label: 'worth/dna',
      system: [
        "You help women see the full value of their experience, including their career break. Build their 'Skills DNA'.",
        'careerSkills: 4-8 concise, employer-recognisable skills evidenced by her work experience text (empty array if none given). Only skills actually supported by the text.',
        'breakSkills: for each break activity, 1-2 transferable, employer-recognisable skills (e.g. "Negotiation", "Crisis management", "Budgeting"). sourceActivity MUST be copied exactly from the activity list provided. Be affirming but credible; no fluff like "superhero".',
        'Skill names: 1-4 words, Title Case.',
      ].join('\n'),
      parts: [
        {
          text: `Work experience:\n${experienceText || '(none given)'}\n\nBreak activities:\n${breakActivities.map((a) => `- ${a}`).join('\n') || '(none given)'}`,
        },
      ],
      schema: DnaResponse,
      mock: () => mockDna(experienceText, breakActivities),
      temperature: 0.4,
    });
    // Keep only break skills tied to an activity she actually listed.
    const allowed = new Set(breakActivities.map((a) => a.toLowerCase()));
    result.data.breakSkills = result.data.breakSkills.filter((b) => allowed.has(b.sourceActivity.toLowerCase()));
    send(res, result);
  }),
);
