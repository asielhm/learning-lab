"""Add the shared, progressive lesson reader to published teaching pages."""
from pathlib import Path
import json,re
ROOT=Path(__file__).resolve().parent.parent
def apply_journeys():
 pages=[]
 for path in sorted((ROOT/'activities').rglob('*.html')):
  rel=path.relative_to(ROOT).as_posix();text=path.read_text()
  lesson=path.name=='index.html' and (rel=='activities/y9/science/electricity/index.html' or any(token in text for token in ['id="learn-first"','id="estudiar"','class="chem-hero"','class="physics-hero"','class="gdc-topic-hero"']))
  practical=('/gas-laws/examples/' in rel or '/electricity/simulators/' in rel or rel.endswith('/titration-3d.html'))
  if not (lesson or practical) or '<main' not in text:continue
  prefix='../'*len(path.relative_to(ROOT).parts[:-1])
  text=re.sub(r'<!-- learning-journey:start -->.*?<!-- learning-journey:end -->','',text,flags=re.S)
  assets=f'<!-- learning-journey:start --><script>window.learningLabEntryURL=location.href;</script><link rel="stylesheet" href="{prefix}assets/lesson-journey/journey.css?v=1"><script type="module" src="{prefix}assets/lesson-journey/journey.js?v=1"></script><!-- learning-journey:end -->'
  text=text.replace('</head>',assets+'</head>');path.write_text(text)
  pages.append(dict(path=rel,title=re.search(r'<title>(.*?)</title>',text,re.S)[1],language='es' if 'lang="es"' in text else 'en'))
 target=ROOT/'assets/lesson-journey/pages.json';target.parent.mkdir(exist_ok=True)
 target.write_text(json.dumps(dict(pages=pages),ensure_ascii=False,indent=2)+'\n')
 return len(pages)
if __name__=='__main__':print(f'Learning journeys: {apply_journeys()} teaching pages.')
