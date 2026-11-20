"""Wire two introductory revision simulators into their own organic classes."""
from pathlib import Path
import json,re
ROOT=Path(__file__).resolve().parent.parent
BASE=ROOT/'activities/y10/chemistry/organic-chemistry'
SECTIONS=[('alcohols-carboxylic-acids','y10-alcohols-acids','Alcohols and carboxylic acids'),('esters-polyesters','y10-esters','Esters: formulas and naming')]
def apply():
 template=(BASE/'alcohols-carboxylic-acids/revision.html').read_text()
 for folder,topic,title in SECTIONS:
  directory=BASE/folder
  if topic=='y10-esters':
   page=template.replace('Alcohols and carboxylic acids',title).replace('y10-alcohols-acids','y10-esters').replace('data-formula-colour="alcohols-acids"','').replace('alcohol-book-1','intro-organic-2')
   (directory/'revision.html').write_text(page)
  else:
   page=template.replace('revision.js?v=alcohol-book-1','revision.js?v=intro-organic-2');(directory/'revision.html').write_text(page)
  path=directory/'index.html';s=path.read_text();review=f'''<section class="chem-review" aria-labelledby="review-title"><div><p class="eyebrow">THIS SECTION ONLY · FORMULAS AND NAMING</p><h2 id="review-title">Ready to test your understanding?</h2><p>60 introductory questions on {'alcohols and carboxylic acids'if topic=='y10-alcohols-acids'else 'simple esters'}: recognising functional groups, reading and writing formulas, naming and simple structural comparisons. No reaction equations or production methods are assessed in this simulator.</p><p><a href="prepare.html">Study the definitions and worked examples →</a></p><p><a href="../{'esters-polyesters'if topic=='y10-alcohols-acids'else 'alcohols-carboxylic-acids'}/revision.html">{'Esters'if topic=='y10-alcohols-acids'else 'Alcohols and carboxylic acids'} have a separate revision simulator →</a></p></div><a href="revision.html">Open this section’s revision simulator →</a></section>'''
  s=re.sub(r'<section class="chem-review".*?</section>',lambda _:review,s,count=1,flags=re.S);path.write_text(s)
 # Remove the old mixed category; the other unit material keeps its original IDs.
 path=ROOT/'assets/revision/questions/y10-organic.json';bank=json.loads(path.read_text());mixed='Alcohols carboxylic acids and esters';bank['categories']=[c for c in bank['categories']if c!=mixed];bank['questions']=[q for q in bank['questions']if q['category']!=mixed];path.write_text(json.dumps(bank,ensure_ascii=False,indent=2)+'\n')
 overview=BASE/'revision.html';s=overview.read_text();s=re.sub(r'<!-- organic-revision-split:start -->.*?<!-- organic-revision-split:end -->','',s,flags=re.S)
 note='<!-- organic-revision-split:start --><aside class="revision-intro"><h2>Choose the right revision simulator</h2><p>This general unit quiz covers hydrocarbons, polymers and the later nitrogen-containing families. The introductory classes have separate question banks:</p><p><a href="alcohols-carboxylic-acids/revision.html">Alcohols and carboxylic acids: formulas, names and groups →</a></p><p><a href="esters-polyesters/revision.html">Esters: formulas, names and groups →</a></p></aside><!-- organic-revision-split:end -->'
 s=s.replace('<section id="revision-app"',note+'<section id="revision-app"',1);overview.write_text(s)
 for path in [BASE/'index.html',BASE/'amines-amides-polyamides/index.html']:
  if path.exists():path.write_text(path.read_text().replace('80 questions','70 questions'))
 p=ROOT/'catalog.json';catalog=json.loads(p.read_text());y=next(y for y in catalog['years']if y['id']=='y10');subject=next(s for s in y['subjects']if s['id']=='chemistry');topic=next(t for t in subject['topics']if t['id']=='organic-chemistry');ids={'alcohols-acids-revision','esters-revision'};topic['activities']=[a for a in topic['activities']if a['id']not in ids]
 for folder,key,title in SECTIONS:
  topic['activities'].append(dict(id='esters-revision'if key=='y10-esters'else'alcohols-acids-revision',title=title+': revision simulator',description='60 introductory questions on naming, structural and molecular formulas, functional groups and simple comparisons. Practice and Test yourself are separate; no reaction assessment.',format='Revision · '+title,duration='Choose your session',href=f'activities/y10/chemistry/organic-chemistry/{folder}/revision.html',image=f'activities/y10/chemistry/organic-chemistry/{folder}/cover.svg'))
 for activity in topic['activities']:
  if activity.get('href')=='activities/y10/chemistry/organic-chemistry/revision.html':activity['description']=activity['description'].replace('80','70')
 p.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
 from brand import apply_branding
 apply_branding()
if __name__=='__main__':apply()
