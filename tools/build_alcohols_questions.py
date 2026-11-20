"""Worksheet-aligned introductory revision: no production or reaction assessment."""
from pathlib import Path
import json
ROOT=Path(__file__).resolve().parent.parent
rows=[]
def q(category,prompt,correct,wrong,why,level='Foundation'):
 n=len(rows);shift=n%4;options=[correct,*wrong];options=options[-shift:]+options[:-shift]if shift else options
 rows.append(dict(id=f'y10-alcohols-acids-foundations-{n+1:03}',category=category,difficulty=level,prompt=prompt,options=options,answer=shift,explanation=why))
def block(category,text):
 for line in text.strip().splitlines():
  prompt,correct,a,b,c,why=line.split(' | ');q(category,prompt,correct,[a,b,c],why)
block('Reading structures and functional groups','''What is a functional group? | A particular arrangement of atoms that gives a family characteristic properties. | The volume of a liquid. | The number of molecules in a bottle. | A name for any carbon chain. | Recognise the complete connected group, not just separate letters.
What does a molecular formula show? | The number of atoms of each element in a molecule. | All bond positions. | The liquid concentration. | The order of laboratory steps. | C₂H₆O counts two C, six H and one O; it does not alone specify connectivity.
What does a condensed structural formula add? | How atoms are connected in groups. | Only the mass of the sample. | The temperature of a molecule. | The volume of water. | CH₃CH₂OH shows a two-carbon chain ending in bonded OH.
Which group identifies the alcohols in this lesson? | –OH bonded to a saturated carbon outside a carboxyl group. | A free OH⁻ ion. | Only C=O. | A carbon chain with no oxygen. | The complete surroundings of OH determine the family.
Which is the complete carboxyl group? | –C(=O)–OH | –CH₂OH | –CH₃ | OH⁻ | The same carbon is double-bonded to O and single-bonded to OH.
Why is the OH in –COOH not an alcohol group? | It is part of a complete carboxyl group on a carbonyl carbon. | It contains no hydrogen. | It contains no oxygen. | Every OH is a free ion. | Identify C=O and O–H together on the same carbon.
What does one line between atoms represent? | A single covalent bond. | A complete molecule. | A free electron. | An atom count of three. | One line represents one shared pair of electrons; a double line represents two.
How many bonds does carbon normally form in these examples? | Four | One | Two | Six | Count a double bond as two when checking carbon valency.
What does the subscript ₃ in CH₃ count? | Three hydrogen atoms on that carbon. | Three carbon atoms. | Three whole molecules. | Three oxygen atoms. | A subscript applies to the element directly before it.
Which correctly distinguishes –OH from OH⁻? | –OH is a bonded group; OH⁻ is a negatively charged ion. | They are always the same free ion. | –OH has no oxygen. | OH⁻ is a carbon chain. | The bond dash and raised minus sign mean different things.''')
compounds=[('methanol','CH₃OH','CH₄O',1,'alcohol'),('ethanol','CH₃CH₂OH','C₂H₆O',2,'alcohol'),('propan-1-ol','CH₃CH₂CH₂OH','C₃H₈O',3,'alcohol'),('propan-2-ol','CH₃CH(OH)CH₃','C₃H₈O',3,'alcohol'),('butan-1-ol','CH₃CH₂CH₂CH₂OH','C₄H₁₀O',4,'alcohol'),('butan-2-ol','CH₃CH(OH)CH₂CH₃','C₄H₁₀O',4,'alcohol'),('methanoic acid','HCOOH','CH₂O₂',1,'carboxylic acid'),('ethanoic acid','CH₃COOH','C₂H₄O₂',2,'carboxylic acid'),('propanoic acid','CH₃CH₂COOH','C₃H₆O₂',3,'carboxylic acid'),('butanoic acid','CH₃CH₂CH₂COOH','C₄H₈O₂',4,'carboxylic acid')]
for name,formula,molecular,n,family in compounds:
 wrong=[x[0].capitalize()for x in compounds if x[0]!=name][:3]
 q('Naming alcohols and carboxylic acids',f'Give the systematic name of {formula}.',name.capitalize(),wrong,f'Count {n} carbon atoms, including any COOH carbon. Use the {family} suffix and the lowest OH position when needed.','Application')
for name,formula,molecular,n,family in compounds:
 wrong=[x[1]for x in compounds if x[1]!=formula][:3]
 q('Writing condensed structural formulas',f'Choose the condensed structural formula of {name}.',formula,wrong,f'{name.capitalize()} has {n} carbons and the complete {"hydroxyl group at the named position"if family=="alcohol"else "terminal COOH group, whose carbon is included in the count"}.','Application')
for name,formula,molecular,n,family in compounds:
 pool=['CH₄O','C₂H₆O','C₃H₈O','C₄H₁₀O','CH₂O₂','C₂H₄O₂','C₃H₆O₂','C₄H₈O₂']
 q('Molecular formulas and atom counts',f'Count the atoms in {formula} ({name}). What is its molecular formula?',molecular,[x for x in pool if x!=molecular][:3],f'Expand every CH group and include the hydrogen on OH. {formula} contains {n} carbons; the total formula is {molecular}.','Application')
block('Numbering and structural isomers','''Why is CH₃CH₂CH₂OH named propan-1-ol rather than propan-3-ol? | Number from the end nearest OH. | Always number from the left of the page. | Ignore the OH position. | There are only two carbons. | The same structure must use the lowest OH locant: 1.
Why is CH₃CH(OH)CH₂CH₃ not called butan-3-ol? | The opposite numbering gives OH position 2. | It has three carbons. | It has no OH. | OH must always be carbon 1. | The chain has four carbons; choose the end giving the lower OH number.
Which pair are two alcohol structural isomers with formula C₃H₈O? | Propan-1-ol and propan-2-ol. | Methanol and ethanol. | Ethanol and ethanoic acid. | Propanoic acid and butanoic acid. | Same molecular formula, different OH connectivity.
What are structural isomers? | Compounds with the same molecular formula but different atom connections. | Two drawings that differ only by rotation. | Any two compounds with oxygen. | Two samples of one molecule at different temperatures. | Connectivity must differ, not merely the orientation of the drawing.
Which carbon is numbered 1 in a simple carboxylic acid? | The carbon of COOH. | The carbon farthest from COOH. | An oxygen atom. | A hydrogen atom. | The functional-group carbon is part of the parent carbon chain.
A student calls CH₃CH₂COOH ethanoic acid. What was missed? | The carbon in COOH, making three carbons in total. | An extra oxygen with no carbon. | The sodium atom. | Two carbon atoms in each H. | Counting all three carbons gives propanoic acid.
What does the 2 in propan-2-ol tell you? | OH is attached to carbon 2. | There are two oxygen atoms. | There are two molecules. | The chain has two carbons. | Propan- means three carbons; the locant labels the OH position.
Which condensed formula puts OH on carbon 2 of a four-carbon chain? | CH₃CH(OH)CH₂CH₃ | CH₃CH₂CH₂CH₂OH | CH₃CH₂CH₂COOH | CH₃OH | Start at the nearest end: the OH-bearing carbon is second.
What is the molecular formula shared by butan-1-ol and butan-2-ol? | C₄H₁₀O | C₄H₈O₂ | C₃H₈O | C₂H₆O | Both have four carbons, ten hydrogens and one oxygen, but different OH positions.
Does rotating a displayed formula create a structural isomer? | No, if the same atoms remain connected. | Yes, every rotation makes a new compound. | Yes, if the paper is turned upside down. | No, because isomers cannot exist. | Compare connections rather than drawing direction.''')
block('Simple properties and family comparisons','''What does aqueous mean? | Dissolved in water. | Always a gas. | Pure acid with no water. | A carbon-free substance. | The term describes a solution with water as solvent.
What is a solvent? | A substance that dissolves another substance. | An atom count. | A bond position. | A type of carbon nucleus. | Ethanol is used as a solvent in many formulated products.
Which ordinary classroom comparison describes ethanol in water? | Approximately neutral. | Identical to sodium hydroxide. | Necessarily a strong acid. | Necessarily pH 0. | Bonded alcohol OH does not make ethanol an ionic hydroxide.
What does weak acid mean for ethanoic acid in water? | Only a proportion of the acid molecules ionise. | The solution must have very little acid per litre. | There is no hydrogen. | The molecules contain no oxygen. | Weak describes the extent of ionisation, not concentration.
What does dilute describe? | A relatively low concentration. | A short carbon chain. | An OH position. | A particular bond angle. | Concentration concerns how much solute is present per stated solution volume.
Can a weak acid be concentrated? | Yes; strength and concentration describe different things. | No; weak always means dilute. | No; acids cannot dissolve. | Yes, because weak means no water. | Partial ionisation and amount per litre are different properties.
Which formula represents a carboxylic acid rather than an alcohol? | CH₃COOH | CH₃OH | CH₃CH₂OH | CH₃CH(OH)CH₃ | Read the whole COOH group, not OH alone.
Which small alcohol is commonly used as a solvent? | Ethanol | Sodium hydroxide | Water-free sodium ions | Carbon dioxide | Ethanol is an alcohol used in formulated solvent mixtures.
What is the usual water-solubility trend as an alcohol carbon chain gets longer? | Solubility generally decreases. | It always doubles for each carbon. | OH disappears automatically. | All members become the same compound. | A larger non-polar carbon chain reduces the influence of the polar hydroxyl group.
Can the formula C₃H₈O alone distinguish propan-1-ol from propan-2-ol? | No; a structural formula is needed to locate OH. | Yes; it specifies every bond. | Yes; it contains a printed position number. | No; neither compound contains oxygen. | Molecular formulas count atoms but do not specify all connections.''')
for item in rows:
 if item['category']=='Numbering and structural isomers':item['difficulty']='Challenge' if 'isomer' in item['prompt'] or 'butan-3' in item['prompt'] else 'Application'
assert len(rows)==60
bank=dict(topicId='y10-alcohols-acids',title='Alcohols and carboxylic acids',categories=list(dict.fromkeys(q['category']for q in rows)),questions=rows)
(ROOT/'assets/revision/questions/y10-alcohols-acids.json').write_text(json.dumps(bank,ensure_ascii=False,indent=2)+'\n')
print('Built 60 worksheet-aligned introductory questions for alcohols/carboxylic acids.')
