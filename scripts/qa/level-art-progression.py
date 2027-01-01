"""Reconstructed exact geometric overlay recipes from the executed source
edit, preserved after workspace reset. Run only against exact reviewed L1
assets in aa11ecb tree; no generated base art or production adoption."""
import base64,hashlib,json
from pathlib import Path
street={
'racket':('rarity-gear/common/racket-drive.webp',['<path d="M95 125L181 92 M89 136L190 99" stroke-width="5"/>','<path d="M83 167Q58 113 101 62Q134 34 179 58Q225 83 216 133Q205 167 167 184" stroke-width="7"/>','<path d="M49 209L64 215M43 218L57 225M36 229L50 235" stroke-width="5"/>','<path d="M111 78L126 66L134 86L119 97Z" fill="accent" stroke-width="2"/><path d="M176 65Q210 87 207 115" stroke-width="3"/>']),
'shoes':('lower-catalog-test/r-shoes-common-sprint.webp',['<path d="M61 149L100 131L112 141" stroke-width="5"/>','<path d="M25 180Q91 219 204 211L228 198M43 180L52 199M97 201L103 215M163 208L170 219" stroke-width="7"/>','<path d="M125 109L150 127M132 103L158 121M142 101L167 117" stroke-width="3"/>','<path d="M180 174L203 169L214 176L191 183Z" fill="accent" stroke-width="2"/>']),
'jersey':('lower-catalog-test/r-jersey-common-motion.webp',['<path d="M51 149L171 86M57 161L180 96" stroke-width="4"/>','<path d="M49 53L80 66L60 104M206 53L178 66L195 105M55 197L65 235M196 197L188 235" stroke-width="7"/>','<path d="M75 234Q127 246 182 234M90 43Q128 65 166 43" stroke-width="3"/>','<path d="M137 77L147 66L157 77L147 88Z" fill="accent" stroke-width="2"/>']),
'shorts':('lower-catalog-test/r-shorts-common-flex.webp',['<path d="M43 95L58 125M213 95L198 125" stroke-width="5"/>','<path d="M44 156Q58 192 60 232M213 156Q198 192 196 232M37 231L105 238M150 238L219 231" stroke-width="7"/>','<path d="M51 51H205M68 56H190" stroke-width="3"/>','<path d="M76 186L87 174L99 185L87 197Z" fill="accent" stroke-width="2"/>']),
'overgrip':('lower-catalog-test/r-overgrip-common-firm.webp',['<path d="M26 147L60 132M42 162L76 147" stroke-width="5"/>','<path d="M29 170Q101 190 222 137M91 214L172 178L214 155" stroke-width="7"/>','<path d="M103 200L112 211M132 186L141 196M161 173L170 183M190 159L199 169" stroke-width="3"/>','<path d="M170 176L188 170L194 180L177 186Z" fill="accent" stroke-width="2"/>']),
'headwear':('headwear-test/r-wristband-common-steady.webp',['<path d="M29 115Q117 83 226 143M32 129Q118 97 228 157" stroke-width="4"/>','<path d="M32 151Q114 125 229 182M39 156Q106 198 196 203" stroke-width="7"/>','<path d="M43 95Q121 70 221 124" stroke-width="3"/>','<path d="M172 142L184 134L196 143L184 153Z" fill="accent" stroke-width="2"/>']),
}
iron={
'racket':('literal-family-test/iron-survivor-racket.webp',['<path d="M96 87Q143 60 194 83M90 94Q143 70 195 93" stroke-width="4"/>','<path d="M68 126Q62 78 109 56Q169 24 221 65Q251 110 207 160Q156 193 91 169" stroke-width="8"/>','<path d="M47 184L33 200M36 192L25 208M29 208L17 220" stroke-width="5"/>','<path d="M92 85Q130 57 160 62M193 75L211 92M204 81L218 101" stroke-width="4"/><path d="M144 121L157 107L170 121L157 135Z" fill="accent" stroke-width="2"/>']),
'shoes':('literal-family-test/iron-survivor-shoes.webp',['<path d="M50 124L80 135L91 130M52 133L80 144L95 139" stroke-width="5"/>','<path d="M33 186Q95 224 212 217L230 203M45 177L58 203M103 205L112 223M172 209L179 224" stroke-width="8"/>','<path d="M75 83L102 93M82 95L111 107M100 110L128 123" stroke-width="4"/>','<path d="M168 186L181 172L202 174L210 187L191 196Z" fill="accent" stroke-width="2"/>']),
'jersey':('literal-family-test/iron-survivor-jersey.webp',['<path d="M59 84L91 94M161 94L195 84" stroke-width="5"/>','<path d="M58 132L91 135L91 165L60 161Z M164 135L198 132L198 161L165 166Z" stroke-width="7"/>','<path d="M104 47L109 238M146 47L145 238M63 211H89M167 211H193" stroke-width="4"/>','<path d="M67 70L83 66L94 79L83 91L69 86Z" fill="accent" stroke-width="3"/>']),
'shorts':('literal-family-test/iron-survivor-shorts.webp',['<path d="M54 122L81 128M175 128L201 122" stroke-width="5"/>','<path d="M48 130L79 133L83 179L46 176Z M178 133L211 130L212 176L175 179Z" stroke-width="7"/>','<path d="M48 68H210M47 229L103 234M151 234L209 229" stroke-width="4"/>','<path d="M75 149L87 137L99 149L87 161Z" fill="accent" stroke-width="2"/>']),
'overgrip':('literal-family-test/iron-survivor-overgrip.webp',['<path d="M25 148Q89 177 206 131M27 157Q89 186 210 140" stroke-width="4"/>','<path d="M31 176Q110 192 220 145M145 222L213 177" stroke-width="8"/>','<path d="M143 208L152 218M160 195L169 205M177 181L187 191M194 168L204 177" stroke-width="4"/>','<path d="M157 213L174 197L185 205L167 222Z" fill="accent" stroke-width="2"/>']),
'headwear':('literal-family-test/iron-survivor-headwear.webp',['<path d="M47 104Q103 70 180 75M50 115Q107 80 182 86" stroke-width="5"/>','<path d="M29 136Q95 117 221 157L234 170M51 82Q126 34 203 71" stroke-width="8"/>','<path d="M39 137Q109 117 221 158" stroke-width="4"/>','<path d="M94 64L109 52L122 68L106 79Z" fill="accent" stroke-width="3"/><path d="M179 82L199 96" stroke-width="4"/>']),
}
slots=['racket','shoes','jersey','shorts','overgrip','headwear'];roles=['drive','sprint','motion','flex','firm','steady']
root=Path('public/assets/career-art');out=root/'level-art-test';out.mkdir(exist_ok=True)
entries={}
for family,rarity,rec,colors in [('street','common',street,['#e45a4d','#293943','#e9d5b6','#f3e6d4']),('iron-survivor','ultra',iron,['#c88b50','#544329','#dbe0ce','#e9bd76'])]:
 for slot,role in zip(slots,roles):
  path,marks=rec[slot];src=root/path;payload=base64.b64encode(src.read_bytes()).decode();rid=f'r:{"wristband" if slot=="headwear" else slot}:{rarity}:{role}'
  item={'base':'/assets/career-art/'+path,'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'levels':{}}
  for level in range(2,6):
   glyphs=''
   for stage in range(level-1):
    mark=marks[stage].replace('accent',colors[stage]);glyphs+=f'<g fill="none" stroke="{colors[stage]}" stroke-linecap="round" stroke-linejoin="round" opacity="{[.91,.87,.95,1][stage]}">{mark}</g>'
   uri=f'data:image/webp;base64,{payload}'
   svg=f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256"><defs><image id="base" width="256" height="256" xlink:href="{uri}"/><mask id="object" mask-type="alpha"><use xlink:href="#base"/></mask></defs><use xlink:href="#base"/><g mask="url(#object)">{glyphs}</g></svg>'
   target=out/f'{family}-{slot}-l{level}.svg';target.write_text(svg)
   item['levels'][str(level)]={'path':'/assets/career-art/level-art-test/'+target.name,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
  entries[rid]=item
Path('src/experimental/waveX2/gearLevelArtTestData.json').write_text(json.dumps(entries,indent=2)+'\n')
print('12 exact L1 bases, 48 deterministic SVG variants')
