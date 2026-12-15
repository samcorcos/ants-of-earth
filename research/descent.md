# Worker families after a founding flight

A colony can lose variation even while its workers flourish. Inspect a daughter's **Family record** in Lineage and compare the variable positions in the founding family with the source. For example, a locus at which every inherited copy reads 1 can no longer produce a 0 in isolation. Adopting unrelated workers can change the labor force immediately. Those workers never enter the breeding pool here.

## What is modeled

* The queen is diploid. A daughter inherits one copy per locus from her mother and one complete set from a haploid sire. Sisters with a shared father still vary through their mother. Each new queen samples one family, so founder effects can remove variation in a single flight. The four independent binary loci track a fictional size tendency. They remain separate from the continuous climate and seasonal isolation models. Advancing an era changes those models and leaves resident worker families in place.
* With gene flow, a flight draws 12 potential mates from a regional population. With the corridor closed or after speciation, candidates draw only from alleles in the natal family. One random mate is the baseline. Two protein spent before departure can bias reproductive success toward males with more or fewer size alleles, or maintain three fathers selected for genetic variety. The same flight seed always samples the same queen and candidates. This experiment represents sexual selection by mate choice. Real queens cannot inspect loci.
* Compare a lean colony facing a food shortage with a large worker on a lone beetle route. Small workers need 22% less baseline sugar but move 22% slower under load. Large workers need 22% more and can split off a piece of beetle alone. These are additive baseline adjustments alongside climate effects. The number of variable loci measures the presence of both alleles among the breeding copies. It says little about allele frequencies or the number of large workers actually available.

## Biological bounds

The distinction between haploid fathers and diploid daughters is a standard pattern in ants. Social organization, queen mating frequency and the importance of genetics in worker size vary across taxa. Nutrition and developmental signals matter. The four lineages share this experiment to allow comparisons. In particular, the pavement ant scenario does not imply that pavement ants have a distinct major caste. Even the leafcutter scenario draws an analogy across genera. The baseline ancestry is a synthetic starting pool, independent of the original six workers' performance. All numeric values, selection rules and compressed flight costs are game choices.

Further reading for review, with journal access unavailable in this environment:

* Hughes, Sumner, Van Borm and Boomsma (2003), *Worker caste polymorphism has a genetic basis in Acromyrmex leaf-cutting ants*, PNAS. A paternal effect on worker size tendencies in Acromyrmex provides a comparative example. Our playable leafcutter represents Atta.
* Anderson, Linksvayer and Smith (2008), *The causes and consequences of genetic caste determination in ants (Hymenoptera: Formicidae)*, Myrmecological News. Comparative context for genetics and development.
* Boomsma and Ratnieks (1996), *Paternity in eusocial Hymenoptera*, Philosophical Transactions of the Royal Society B. Context for variation in paternity across social insects.

Run `node --test tests/descent.test.js` for the competing strategies, family sampling and ordinary flight controls.
