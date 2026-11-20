"""Introductory ester naming, connectivity and formula questions; no reactions."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
rows=[]
def q(category,prompt,correct,wrong,why,level='Foundation'):
 n=len(rows);shift=n%4;options=[correct,*wrong];options=options[-shift:]+options[:-shift]if shift else options
 rows.append(dict(id=f'y10-esters-foundations-{n+1:03}',category=category,difficulty=level,prompt=prompt,options=options,answer=shift,explanation=why))
def block(category,text):
 for line in text.strip().splitlines():
  p,c,a,b,d,why=line.split(' | ');q(category,p,c,[a,b,d],why)
block('Recognising ester structures','''Which connected group identifies a simple ester? | –C(=O)–O– joined to another carbon group. | A free OH⁻ ion. | A lone C=C double bond. | An isolated NH₂ group. | An ester has a carbonyl carbon bonded to an oxygen bridge; the bridge connects to the alkyl part.
How many oxygen atoms are in the single ester group studied here? | Two | One | Three | Zero | One oxygen is double-bonded to carbon, and the other is the single-bonded bridge.
What is a carbonyl group? | C=O | C–H | O–H | C–C | The double line indicates a double bond between carbon and oxygen.
Which formula shows a simple ester? | CH₃COOCH₃ | CH₃CH₂OH | CH₃COOH | CH₃CH₃ | Expand it as CH₃–C(=O)–O–CH₃ to see the ester link.
What distinguishes CH₃COOCH₃ from CH₃COOH structurally? | The bridging oxygen is bonded to CH₃ rather than H. | It has no carbonyl. | It contains sodium. | Both have identical atom connections. | The acid ends C(=O)–OH; the ester ends C(=O)–O–carbon group.
How many words are used in the simple ester names here? | Two | One | Four | None | Write the alkyl name first and the alkanoate name second, such as methyl ethanoate.
Which part is written first in methyl ethanoate? | Methyl, the alkyl part attached through the single-bonded oxygen. | Ethanoate, the carbonyl-side part. | The molecular formula. | The boiling point. | Identify the oxygen bridge and read the carbon group on its non-carbonyl side.
Which ending identifies the second word of these ester names? | –oate | –ol | –ene | –amine | Examples include methanoate, ethanoate, propanoate and butanoate.
What does the molecular formula of an ester show? | Its total atom counts. | Which oxygen bond is double by itself. | The order of every bond. | Its volume in a bottle. | Connectivity requires a structural formula, not only an atom count.
Can different ester structures share a molecular formula? | Yes; the carbon atoms can be distributed differently on the two sides. | No; every molecular formula specifies one connection pattern. | No; esters contain no carbon. | Yes; because oxygen atoms are ignored. | Methyl propanoate and ethyl ethanoate both have C₄H₈O₂ but different connections.''')
acids=[('methanoate','H',1),('ethanoate','CH₃',2),('propanoate','CH₃CH₂',3),('butanoate','CH₃CH₂CH₂',4)]
alkyls=[('methyl','CH₃',1),('ethyl','CH₂CH₃',2),('propyl','CH₂CH₂CH₃',3)]
data=[]
for alk,tail,b in alkyls:
 for acid,head,a in acids:
  if len(data)>=10:break
  n=a+b;data.append(dict(name=alk+' '+acid,formula=head+'COO'+tail,alkyl=alk,acid=acid,n=n,a=a,b=b,molecular=f'C{n}H{2*n}O₂'.translate(str.maketrans('0123456789','₀₁₂₃₄₅₆₇₈₉'))))
for r in data:
 q('Naming esters',f'Name the ester {r["formula"]}.',r['name'],[x['name']for x in data if x['name']!=r['name']][:3],f'The oxygen-linked alkyl part has {r["b"]} carbons: {r["alkyl"]}. The carbonyl-side part has {r["a"]} carbons, including C=O: {r["acid"]}. Write {r["name"]}.','Application')
for r in data:
 q('Writing ester structural formulas',f'Choose the condensed structural formula of {r["name"]}.',r['formula'],[x['formula']for x in data if x['formula']!=r['formula']][:3],f'{r["name"]} contains a {r["alkyl"]} group bonded through O and a {r["acid"]} carbonyl-side part. The connected formula is {r["formula"]}.','Application')
for r in data:
 pool=['C₂H₄O₂','C₃H₆O₂','C₄H₈O₂','C₅H₁₀O₂','C₆H₁₂O₂']
 q('Molecular formulas and carbon counts',f'What is the molecular formula of {r["formula"]} ({r["name"]})?',r['molecular'],[p for p in pool if p!=r['molecular']][:3],f'Count {r["a"]} + {r["b"]} = {r["n"]} carbons and both oxygen atoms. Expanding the condensed groups gives {r["molecular"]}. These examples are saturated, acyclic esters with one ester group.','Application')
for r in data:
 q('Reading the alkyl part',f'In {r["formula"]}, what is the alkyl part after the oxygen bridge?',r['alkyl'],[a for a in ['methyl','ethyl','propyl','butyl']if a!=r['alkyl']],f'The part attached to the single-bonded oxygen has {r["b"]} carbons, so the first name is {r["alkyl"]}.')
for r in data:
 q('Reading the alkanoate part',f'In {r["formula"]}, what is the carbonyl-side alkanoate name?',r['acid'],[a[0]for a in acids if a[0]!=r['acid']],f'Include the carbonyl carbon: there are {r["a"]} carbons on this side. This gives {r["acid"]}.')
for i,item in enumerate(rows):
 if item['category']=='Molecular formulas and carbon counts' and i%3==0:item['difficulty']='Challenge'
assert len(rows)==60
bank=dict(topicId='y10-esters',title='Esters: formulas and naming',categories=list(dict.fromkeys(q['category']for q in rows)),questions=rows)
(ROOT/'assets/revision/questions/y10-esters.json').write_text(json.dumps(bank,ensure_ascii=False,indent=2)+'\n')
print('Built 60 introductory ester questions.')
