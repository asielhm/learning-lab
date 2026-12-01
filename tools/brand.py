"""Idempotent, accessible Learning Lab by Asiel logo lockups for published pages."""
from pathlib import Path
import re
ROOT=Path(__file__).resolve().parent.parent
SIGNATURE='<span class="ll-brand-name"><span class="ll-brand-title">Learning <span>Lab</span></span><span class="ll-brand-by">by <b>Asiel</b></span><span class="ll-brand-tagline">A PLACE FOR CURIOUS MINDS</span></span>'
CLASSES={'wordmark','brand','blood-brand','footer-brand','brand-lockup'}
def brand_html(text,prefix='',dashboard=False):
 changed=False
 home_label='Learning Lab by Asiel · Inicio' if re.search(r'<html[^>]*lang=[\"\']es',text) else 'Learning Lab by Asiel home'
 def lockup(match):
  nonlocal changed
  anchor=match.group(0);opening=re.match(r'<a\b[^>]*>',anchor).group(0)
  c=re.search(r'class=[\"\']([^\"\']*)[\"\']',opening)
  if not c or not set(c[1].split())&CLASSES:return anchor
  if 'learning-lab-logo.png' not in anchor and not re.search(r'learning\s*(?:<[^>]+>)*\s*lab',anchor,re.I):return anchor
  changed=True
  if 'll-brand-lockup' not in c[1].split():opening=opening[:c.start(1)]+c[1]+' ll-brand-lockup'+opening[c.end(1):]
  opening=re.sub(r'aria-label=[\"\'][^\"\']*[\"\']',f'aria-label="{home_label}"',opening)
  if 'aria-label=' not in opening:opening=opening[:-1]+f' aria-label="{home_label}">'
  image=re.search(r'<img\b[^>]*learning-lab-logo\.png[^>]*>',anchor)
  image=image.group(0) if image else f'<img class="brand-logo" src="{prefix}assets/brand/learning-lab-logo.png" width="44" height="44" alt="">'
  return opening+image+SIGNATURE+'</a>'
 text=re.sub(r'<a\b[^>]*>.*?</a>',lockup,text,flags=re.S)
 if changed:
  if dashboard:
   style=(ROOT/'assets/brand/brand.css').read_text();text=re.sub(r'<style id="asiel-brand">.*?</style>','',text,flags=re.S);text=text.replace('</head>',f'<style id="asiel-brand">{style}</style></head>')
  else:
   if re.search(r'<link\b[^>]*assets/brand/brand\.css[^>]*>',text):text=re.sub(r'assets/brand/brand\.css(?:\?[^\"\']*)?', 'assets/brand/brand.css?v=asiel-2',text)
   else:text=text.replace('</head>',f'<link rel="stylesheet" href="{prefix}assets/brand/brand.css?v=asiel-2"></head>')
  text=re.sub(r'<title>(.*?)</title>',lambda m:'<title>'+m[1].replace('Learning Lab by Asiel','Learning Lab').replace('Learning Lab','Learning Lab by Asiel')+'</title>',text,flags=re.S)
 return text

def copyright_html(text,relative_path,prefix='',dashboard=False):
 # The Y9 heart viewer retains its source-model attribution and existing footer.
 if relative_path=='activities/y9/science/circulatory-system/index.html':return text
 embedded=relative_path.startswith('activities/y12/maths/gdc-trainer/')
 css_name='copyright-embedded.css' if embedded else 'copyright.css'
 if dashboard:
  text=re.sub(r'<style id="learning-lab-copyright">.*?</style>','',text,flags=re.S)
  text=text.replace('</head>','<style id="learning-lab-copyright">'+(ROOT/'assets/brand'/css_name).read_text()+'</style></head>')
 elif not re.search(r'<link\b[^>]*assets/brand/'+re.escape(css_name),text):
  text=text.replace('</head>',f'<link rel="stylesheet" href="{prefix}assets/brand/{css_name}?v=1"></head>')
 if embedded:return text
 # Only remove this platform-wide link; keep source/licence files and other credits.
 text=re.sub(r'<a\b[^>]*>\s*Heart model: BodyParts3D.*?</a>','',text,flags=re.S)
 spanish=bool(re.search(r'<html[^>]*lang=[\"\']es',text))
 notice='© 2026 Asiel Hernandez Martínez. '+('Todos los derechos reservados.' if spanish else 'All rights reserved.')
 markup=f'<small class="ll-copyright">{notice}</small>'
 if 'class="ll-copyright"' in text:
  return re.sub(r'<small class="ll-copyright">.*?</small>',markup,text,flags=re.S)
 footers=list(re.finditer(r'<footer\b[^>]*>.*?</footer>',text,flags=re.S))
 if footers:
  last=footers[-1];footer=last[0];opening=re.match(r'<footer\b[^>]*>',footer)[0]
  c=re.search(r'class=[\"\']([^\"\']*)[\"\']',opening)
  if c:
   if 'll-has-copyright' not in c[1].split():new_opening=opening[:c.start(1)]+c[1]+' ll-has-copyright'+opening[c.end(1):]
   else:new_opening=opening
  else:new_opening=opening[:-1]+' class="ll-has-copyright">'
  footer=new_opening+footer[len(opening):-len('</footer>')]+markup+'</footer>'
  text=text[:last.start()]+footer+text[last.end():]
 else:text=text.replace('</body>','<footer class="ll-copyright-footer ll-has-copyright">'+markup+'</footer></body>')
 return text

def apply_branding():
 paths=[*ROOT.glob('*.html'),*(ROOT/'activities').rglob('*.html'),*(ROOT/'teacher').rglob('*.html')];count=0
 for path in paths:
  prefix='../'*len(path.relative_to(ROOT).parts[:-1]);old=path.read_text();new=copyright_html(brand_html(old,prefix),str(path.relative_to(ROOT)),prefix)
  if new!=old:path.write_text(new);count+=1
 dashboard=ROOT/'google-apps-script/Dashboard.html';old=dashboard.read_text();new=copyright_html(brand_html(old,dashboard=True),'google-apps-script/Dashboard.html',dashboard=True)
 if new!=old:dashboard.write_text(new);count+=1
 from build_learning_journeys import apply_journeys
 apply_journeys()
 return count
if __name__=='__main__':print(f'Branded {apply_branding()} pages with Learning Lab by Asiel.')
