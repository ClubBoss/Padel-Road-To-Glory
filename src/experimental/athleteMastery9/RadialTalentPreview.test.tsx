import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { RADIAL_NODES, RadialTalentPreview, isRadialTalentPreviewLocation, type RadialTechniqueView } from './RadialTalentPreview';
import { TECHNIQUE_IDS_V1, TECHNIQUE_REQUIREMENTS_V1, techniqueAdmittedV1, type TechniqueIdV1 } from './techniqueRegistryV1';
import { ordinaryTechniqueName } from '../talentV03/ordinaryTechniqueCopy';

it('opens only on an explicit loopback development address',()=>{
  const address={pathname:'/playtest',hostname:'localhost',hash:'#radial-talent-test'};
  expect(isRadialTalentPreviewLocation(true,address)).toBe(true);
  expect(isRadialTalentPreviewLocation(false,address)).toBe(false);
  for(const change of [{hostname:'example.com'},{pathname:'/'},{hash:''},{hash:'#radial-talent-test&other=1'}])
    expect(isRadialTalentPreviewLocation(true,{...address,...change})).toBe(false);
});

it('maps four poles and every unique pair without inventing a registry technique',()=>{
  expect(RADIAL_NODES.filter(n=>n.axes.length===1).map(n=>[n.label,n.x,n.y])).toEqual([
    ['Fire',50,14],['Air',85,50],['Earth',50,86],['Water',15,50]]);
  const pairs=RADIAL_NODES.filter(n=>n.axes.length===2).map(n=>[...n.axes].sort().join('+'));
  expect(new Set(pairs).size).toBe(6);
  expect(pairs).toHaveLength(6);
  const actual=RADIAL_NODES.flatMap(n=>n.technique?[n.technique]:[]).sort();
  expect(actual).toEqual([...TECHNIQUE_IDS_V1].sort());
  for(const n of RADIAL_NODES){
    if(n.technique)expect([...n.axes].sort()).toEqual(Object.keys(TECHNIQUE_REQUIREMENTS_V1[n.technique]).sort());
    else expect(n.concept).toBeDefined();
  }
});

it('renders only parent-provided status and never a concept purchase or a duplicate technique action',()=>{
  const techniques=Object.fromEntries(TECHNIQUE_IDS_V1.map(id=>[id,{
    name:ordinaryTechniqueName(id,false),status:id==='flat_drive'?'equipped':'locked',tier:1,admitted:techniqueAdmittedV1(id)
  }])) as Record<TechniqueIdV1,RadialTechniqueView>;
  const props={ranks:{power:2,control:1,agility:1,endurance:0},techniques,selected:'flat_drive' as const,onTechnique:vi.fn(),onConcept:vi.fn()};
  const initial=renderToStaticMarkup(<RadialTalentPreview {...props}/>);
  expect(initial.match(/data-testid="rt-(?!concept-focus)[a-z_]+"/g)).toHaveLength(10);
  expect(initial).toContain('Fire: Flat Drive, Power R2 · On court');
  expect(initial).toContain('Earth: Reset Lob, Endurance R0 · Concept');
  expect(initial).not.toContain('ordinary-technique-');
  expect(initial).not.toContain('<small>Flat Drive</small>');
  expect(initial).toContain('<small>Power R2</small>');
  expect(initial).toContain('<small>Concept</small>');
  const concept=renderToStaticMarkup(<RadialTalentPreview {...props} concept="heavy_angle"/>);
  expect(concept).toContain('Design concept · not available in play. No points can be spent here.');
  expect(concept).not.toContain('ordinary-technique-');
  expect(props.onTechnique).not.toHaveBeenCalled();
  expect(props.onConcept).not.toHaveBeenCalled();
});
