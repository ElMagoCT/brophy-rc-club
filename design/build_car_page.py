"""One-off (2026-12-06): writes car/index.html (the new "The car" page) from design/head.txt and the
old remote page's SVG, and turns remote/index.html into a redirect to car/. Kept for reference."""
from pathlib import Path
R = Path(__file__).resolve().parent.parent
HEAD = (R / 'design/head.txt').read_text(encoding='utf-8')
old = (R / 'remote/index.html').read_text(encoding='utf-8')
if '<svg viewBox="0 0 320 300"' in old:
    a = old.index('<svg viewBox="0 0 320 300"'); b = old.index('</svg>', a) + 6
    rs = old[a:b]
    (R / 'design/remote.svg.txt').write_text(rs, encoding='utf-8')
else:
    rs = (R / 'design/remote.svg.txt').read_text(encoding='utf-8')
# re-label the remote for the club's transmitter: 7 parts, no bind/reverse callouts
rs = rs.replace('font-family="Share Tech Mono, monospace"', 'font-family="Oswald, sans-serif" font-weight="700"')
rs = rs.replace('#b0532a', '#c4202a')
rs = rs.replace('<circle cx="215" cy="128" r="12"/></g>', '</g>')
rs = rs.replace('<text x="215" y="133">8</text></g>', '</g>')
rs = rs.replace('<path d="M215 116 L210 108"/>', '')
rs = rs.replace('fill="var(--glass-2)"', 'fill="#fbf8f2"')
rs = rs.replace('aria-label="A pistol-grip RC remote, numbered parts"', 'aria-label="The club remote: a pistol grip with numbered parts"')

CAR = '''<svg viewBox="0 0 420 270" role="img" aria-label="The car from above, with its main parts numbered">
  <g fill="none" stroke="#1d1716" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
    <g fill="#2b2422"><rect x="58" y="22" width="74" height="44" rx="12"/><rect x="58" y="204" width="74" height="44" rx="12"/>
      <rect x="292" y="22" width="74" height="44" rx="12"/><rect x="292" y="204" width="74" height="44" rx="12"/></g>
    <g stroke="#6c5f56" stroke-width="2"><path d="M70 30v28M82 30v28M94 30v28M106 30v28M118 30v28M70 212v28M82 212v28M94 212v28M106 212v28M118 212v28M304 30v28M316 30v28M328 30v28M340 30v28M352 30v28M304 212v28M316 212v28M328 212v28M340 212v28M352 212v28"/></g>
    <path d="M95 66V204M329 66V204"/>
    <rect x="56" y="104" width="318" height="62" rx="18" fill="#fbf8f2"/>
    <path d="M110 135H316" stroke="#8e121a" stroke-width="5"/>
    <circle cx="95" cy="135" r="15" fill="#e5dac8"/><circle cx="329" cy="135" r="15" fill="#e5dac8"/>
    <rect x="128" y="146" width="132" height="22" rx="4" fill="#c4202a" stroke="#4f070c"/>
    <circle cx="160" cy="122" r="16" fill="#e5dac8"/><circle cx="160" cy="122" r="6"/>
    <rect x="196" y="108" width="42" height="26" rx="4" fill="#e5dac8"/>
    <rect x="248" y="110" width="24" height="18" rx="3" fill="#e5dac8"/><path d="M262 110 L270 70"/>
    <rect x="286" y="118" width="22" height="34" rx="3" fill="#e5dac8"/><path d="M297 152 L318 196M297 118 L318 74"/>
  </g>
  <g font-family="Oswald, sans-serif" font-weight="700" font-size="15" text-anchor="middle">
    <g fill="#c4202a"><circle cx="194" cy="196" r="13"/><circle cx="217" cy="80" r="13"/><circle cx="160" cy="84" r="13"/>
      <circle cx="388" cy="135" r="13"/><circle cx="278" cy="58" r="13"/><circle cx="30" cy="135" r="13"/></g>
    <g fill="#fff"><text x="194" y="201">1</text><text x="217" y="85">2</text><text x="160" y="89">3</text>
      <text x="388" y="140">4</text><text x="278" y="63">5</text><text x="30" y="140">6</text></g>
  </g>
  <g stroke="#c4202a" stroke-width="1.6" fill="none">
    <path d="M194 183 L194 170"/><path d="M217 93 L217 106"/><path d="M160 97 L160 104"/>
    <path d="M375 135 L311 135"/><path d="M272 66 L268 76"/><path d="M43 135 L78 135"/>
  </g>
</svg>'''

BODY = (R / 'design/car.body.html').read_text(encoding='utf-8').replace('{{CAR}}', CAR).replace('{{REMOTE}}', rs)
(R / 'car').mkdir(exist_ok=True)
(R / 'car/index.html').write_text(HEAD.format(title='The car', desc="The club's RC car and remote: the parts, how it works, the speed dial (25% on Level 1) and LiPo care.") + BODY, encoding='utf-8')
(R / 'remote/index.html').write_text('''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>The car · Brophy RC</title>
<meta name="robots" content="noindex, nofollow">
<meta http-equiv="refresh" content="0; url=../car/">
<link rel="canonical" href="../car/">
</head><body><p>This page moved: <a href="../car/">The car</a>.</p></body></html>
''', encoding='utf-8')
print('ok')
