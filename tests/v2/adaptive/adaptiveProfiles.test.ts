/**
 * Career profiles derived from careerConfig.ts, contrast pairs P1–P8, V1–V8, Stage 1 adjacency.
 */
import { describe, expect, it } from 'vitest';
import {
  adjacencyConflicts,
  adjacencyViolations,
  buildCareerProfiles,
  buildContrastPairs,
  DOMAIN_SCREENING_CYCLE,
  validateProfiles,
} from '../../../src/v2/adaptive/profiles.ts';
import { defaultModel } from './helpers.ts';

const config = defaultModel().config;
const profiles = buildCareerProfiles(config);
const pairs = buildContrastPairs(profiles);

describe('career profiles', () => {
  it('covers all 16 directions with the R2.1 E2 core domains', () => {
    const expected: Record<string, string[]> = {
      'frontend-engineer': ['ui_frontend'], 'backend-engineer': ['server_apis'], 'full-stack-engineer': ['ui_frontend', 'server_apis'],
      'ai-engineer': ['ai_applications'], 'ml-engineer': ['ml_modeling'], 'data-engineer': ['data_pipelines'], 'cloud-engineer': ['cloud_infrastructure'],
      cybersecurity: ['security_defense'], 'qa-testing': ['quality_testing'], 'embedded-iot': ['embedded_hardware'], 'systems-programmer': ['low_level_systems'],
      'systems-architect': ['system_design'], 'product-management': ['product_strategy'], 'ui-ux-design': ['visual_interaction_design'],
      'devops-platform': ['automation_reliability'], 'mobile-engineering': ['mobile_apps'],
    };
    expect(profiles).toHaveLength(16);
    for (const p of profiles) expect([...p.coreDomains].sort(), p.id).toEqual([...expected[p.id]!].sort());
    expect(profiles.filter((p) => p.conjunctive).map((p) => p.id)).toEqual(['full-stack-engineer']);
  });

  it('passes the E2.3 validator rules V1–V8', () => {
    expect(validateProfiles(config, profiles, pairs)).toEqual([]);
  });

  it('detects V2/V8 violations (two careers with the same single core)', () => {
    const broken = profiles.map((p) => (p.id === 'mobile-engineering' ? { ...p, coreDomains: ['ui_frontend'] } : p));
    const codes = validateProfiles(config, broken, pairs).map((i) => i.code);
    expect(codes).toContain('V2');
    expect(codes).toContain('V8');
  });

  it('detects V4 (a domain both core and supporting)', () => {
    const broken = profiles.map((p) => (p.id === 'backend-engineer' ? { ...p, supportingDomains: ['server_apis'] } : p));
    expect(validateProfiles(config, broken, pairs).map((i) => i.code)).toContain('V4');
  });
});

describe('contrast pairs', () => {
  it('reproduces the E3 domain contrast targets for P1–P7', () => {
    const byId = new Map(pairs.map((p) => [p.id, p] as const));
    expect([...byId.get('P1')!.domainTargets].sort()).toEqual(['ai_applications', 'ml_modeling']);
    expect([...byId.get('P2')!.domainTargets].sort()).toEqual(['automation_reliability', 'cloud_infrastructure']);
    expect([...byId.get('P3')!.domainTargets].sort()).toEqual(['low_level_systems', 'system_design']);
    expect([...byId.get('P4')!.domainTargets].sort()).toEqual(['mobile_apps', 'ui_frontend']);
    expect(byId.get('P5')!.domainTargets).toEqual(['server_apis']);
    expect(byId.get('P6')!.domainTargets).toEqual(['ui_frontend']);
    expect([...byId.get('P7')!.domainTargets].sort()).toEqual(['automation_reliability', 'quality_testing']);
    expect(byId.get('P3')!.facetTargets).toEqual(['scope']);
  });

  it('expands P8 against the 13 proposed implementation careers', () => {
    const p8 = pairs.filter((p) => p.pairNumber === 8);
    expect(p8).toHaveLength(13);
    expect(p8.map((p) => p.careers[1])).not.toContain('ui-ux-design');
    expect(p8.map((p) => p.careers[1])).not.toContain('systems-architect');
    expect(p8.every((p) => p.domainTargets.includes('product_strategy') && p.facetTargets.includes('role_focus'))).toBe(true);
  });
});

describe('Stage 1 adjacency (B4)', () => {
  const conflicts = adjacencyConflicts(profiles, pairs);
  it('uses a screening cycle of all 15 domains with no forbidden neighbours (P8 included)', () => {
    expect([...DOMAIN_SCREENING_CYCLE].sort()).toEqual([...config.domains.map((d) => d.id)].sort());
    expect(adjacencyViolations(DOMAIN_SCREENING_CYCLE, conflicts, true)).toEqual([]);
    expect(conflicts.has('embedded_hardware|product_strategy')).toBe(true);
  });

  it('keeps every contiguous window of the cycle valid', () => {
    for (let o = 0; o < 15; o += 1) {
      const rotated = [...DOMAIN_SCREENING_CYCLE.slice(o), ...DOMAIN_SCREENING_CYCLE.slice(0, o)];
      expect(adjacencyViolations(rotated.slice(0, 10), conflicts)).toEqual([]);
      expect(adjacencyViolations(rotated.slice(10), conflicts)).toEqual([]);
    }
  });

  it('would catch a forbidden neighbour', () => {
    expect(adjacencyViolations(['ai_applications', 'ml_modeling'], conflicts)).toEqual(['ai_applications|ml_modeling']);
  });
});
