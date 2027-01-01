import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { RADIAL_NODES, RadialTalentPreview, isRadialTalentPreviewLocation, type RadialTechniqueView } from './RadialTalentPreview';
import {
  SKILL_WEB_EDGES,
  SKILL_WEB_NODES,
  SKILL_WEB_SCHOOLS,
  prerequisitePathIds,
  schoolNodesForView,
} from './skillWebManifest';
import { TECHNIQUE_IDS_V1, TECHNIQUE_REQUIREMENTS_V1, techniqueAdmittedV1, type TechniqueIdV1 } from './techniqueRegistryV1';
import { ordinaryTechniqueName } from '../talentV03/ordinaryTechniqueCopy';

it('opens only on an explicit loopback development address', () => {
  const address = { pathname: '/playtest', hostname: 'localhost', hash: '#radial-talent-test' };
  expect(isRadialTalentPreviewLocation(true, address)).toBe(true);
  expect(isRadialTalentPreviewLocation(false, address)).toBe(false);
  for (const change of [{ hostname: 'example.com' }, { pathname: '/' }, { hash: '' }, { hash: '#radial-talent-test&other=1' }])
    expect(isRadialTalentPreviewLocation(true, { ...address, ...change })).toBe(false);
});

it('defines a data-driven 34-node web with 4 schools, 6 unique hybrids (2 opposite), and exact registry alignment', () => {
  expect(SKILL_WEB_SCHOOLS).toHaveLength(4);
  expect(SKILL_WEB_NODES).toHaveLength(34);
  expect(new Set(SKILL_WEB_NODES.map(n => n.id)).size).toBe(34);

  for (const school of SKILL_WEB_SCHOOLS) {
    const schoolNodes = SKILL_WEB_NODES.filter(n => n.school === school.id);
    expect(schoolNodes).toHaveLength(7);
    expect(schoolNodes.filter(n => n.kind === 'core')).toHaveLength(1);
    expect(schoolNodes.filter(n => n.kind === 'capstone')).toHaveLength(1);
    // Each focused school view contains its 7 school nodes + 3 connected hybrid routes.
    expect(schoolNodesForView(school.id)).toHaveLength(10);
  }

  const hybrids = SKILL_WEB_NODES.filter(n => n.kind === 'hybrid');
  expect(hybrids).toHaveLength(6);
  expect(hybrids.filter(n => n.oppositeBridge)).toHaveLength(2);
  const pairs = hybrids.map(n => [...n.axes].sort().join('+'));
  expect(new Set(pairs).size).toBe(6);

  // Every registered technique maps 1:1 to a manifest node with matching axes; no invented registry IDs.
  const bound = SKILL_WEB_NODES.flatMap(n => (n.technique ? [n.technique] : [])).sort();
  expect(bound).toEqual([...TECHNIQUE_IDS_V1].sort());
  for (const n of SKILL_WEB_NODES) {
    if (n.technique) expect([...n.axes].sort()).toEqual(Object.keys(TECHNIQUE_REQUIREMENTS_V1[n.technique]).sort());
    else expect(n.conceptSummary).toBeTruthy();
  }

  // Prerequisite edges reference valid nodes and trace back cleanly to school cores.
  expect(SKILL_WEB_EDGES.length).toBeGreaterThanOrEqual(30);
  const viboraPath = prerequisitePathIds('fire_vibora_finish');
  expect(viboraPath.has('flat_drive')).toBe(true);
  expect(viboraPath.has('fire_clean_transfer')).toBe(true);
  expect(RADIAL_NODES).toHaveLength(10);
});

it('renders only parent-provided status, highlights next actionable node, and never invents a concept action', () => {
  const techniques = Object.fromEntries(
    TECHNIQUE_IDS_V1.map(id => [
      id,
      {
        name: ordinaryTechniqueName(id, false),
        status: id === 'flat_drive' ? 'equipped' : id === 'net_rush' ? 'ready-to-learn' : 'locked',
        tier: 1,
        admitted: techniqueAdmittedV1(id),
      },
    ]),
  ) as Record<TechniqueIdV1, RadialTechniqueView>;
  const props = {
    ranks: { power: 2, control: 1, agility: 1, endurance: 0 },
    techniques,
    selected: 'flat_drive' as const,
    onTechnique: vi.fn(),
    onConcept: vi.fn(),
  };
  const initial = renderToStaticMarkup(<RadialTalentPreview {...props} />);
  expect(initial.match(/data-testid="rt-(?!concept-focus|scope-)[a-z_]+"/g)).toHaveLength(10);
  expect(initial).toContain('Fire: Flat Drive, Power R2 · On court');
  expect(initial).toContain('Earth: Reset Lob, Endurance R0 · Concept');
  expect(initial).toContain('data-testid="rt-net_rush" data-tone="ready-to-learn" data-visual-state="ready" data-next-action="true"');
  expect(initial).toContain('data-testid="rt-scope-all"');
  expect(initial).toContain('data-testid="rt-scope-power"');
  expect(initial).not.toContain('ordinary-technique-');

  const concept = renderToStaticMarkup(<RadialTalentPreview {...props} concept="heavy_angle" />);
  expect(concept).toContain('Heavy Angle');
  expect(concept).toContain('Design concept · not available in play. No points can be spent here.');
  expect(concept).not.toContain('ordinary-technique-');

  const branchConcept = renderToStaticMarkup(<RadialTalentPreview {...props} concept="fire_vibora_finish" />);
  expect(branchConcept).toContain('Vibora Whip');
  expect(branchConcept).toContain('School capstone');
  expect(branchConcept).toContain('Design concept · not available in play. No points can be spent here.');
  expect(props.onTechnique).not.toHaveBeenCalled();
  expect(props.onConcept).not.toHaveBeenCalled();
});
