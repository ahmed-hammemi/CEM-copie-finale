## Hammemi Ahmed

### 1. Accueil et installation industrielle

Bonjour, nous sommes Hammemi Ahmed et Thamer Mokhtari. Notre projet **CEM LAB** répond à une question simple. Comment le circuit de puissance peut-il perturber la mesure d’un capteur, et comment réduire cette perturbation ?

*Sur le schéma, montre le variateur, le moteur, puis le capteur et l’automate.*

Le variateur alimente le moteur par le câble de puissance. Le capteur transmet sa mesure à l’automate par le câble de signal. C’est cette mesure que nous voulons protéger.

### 2. Théorie CEM

Nous étudions deux chemins de perturbation. Dans le premier, la perturbation passe **entre deux câbles proches**. Dans le second, elle apparaît **sur un conducteur de retour partagé**.

### 3. Diaphonie capacitive

Quand les deux câbles sont proches, ils se comportent comme les deux plaques d’un petit condensateur. On représente ce couplage par la **capacité mutuelle \(C_m\)**. Quand la tension du variateur monte ou descend rapidement, un courant parasite est injecté dans le circuit voisin. Ce courant crée une tension parasite côté capteur.

*Avec les réglages de départ, clique sur « Sans protection ». Indique un front de la courbe bleue, puis pointe le graphique du courant.*

La **courbe bleue** montre la tension du variateur. À chaque montée ou descente rapide, le graphique du courant montre une impulsion. Entre deux fronts, la tension du variateur est stable et le courant injecté retombe à zéro dans le modèle. La **courbe rose** montre la tension parasite côté capteur. Elle augmente pendant le front, puis diminue progressivement. Son maximum est de **8,69 V**.

*Clique sur « Avec protections ». Montre la baisse du pic sur le graphique de tension, puis les chiffres dans le tableau.*

Quand on divise la capacité mutuelle par deux, le maximum descend de **8,69 à 4,54 V**. Réduire la résistance d’entrée seule apporte un gain plus faible. En réduisant les deux ensemble, on obtient **4,34 V**. Dans cet essai, **réduire le couplage entre les câbles apporte l’essentiel du gain**.

Je passe la parole à Thamer pour le deuxième phénomène.

## Thamer Mokhtari

### 4. Couplage par impédance commune

*Montre le tronçon violet \(Z_c\), entre A et B, sur le schéma.*

Ici, les deux circuits partagent une portion de retour. Quand le courant perturbateur traverse cette portion, il crée une chute de tension entre le **0 V du capteur** et le **0 V de l’automate**. Le capteur peut mesurer correctement, mais l’automate peut lire une valeur faussée parce que leurs références sont décalées.

*Avec les réglages de départ, clique sur « Sans protection ». Pointe les trois courbes.*

La **courbe bleue** montre la chute due à la résistance du retour. Elle suit le courant. La **courbe orange** montre l’effet de l’inductance. Elle dépend de la vitesse à laquelle le courant varie. La **courbe rose** est la somme des deux. Elle reste proche de la bleue, car la résistance domine dans cet essai. Le maximum est d’environ **1,002 V**.

*Clique sur « Avec protections ». Montre les deux courbes les plus proches, puis le tableau.*

Si on réduit la résistance seule, on descend à **0,504 V**. Si on réduit l’inductance seule, la tension reste proche de **1 V**. En réduisant les deux, on obtient **0,501 V**. Les deux courbes les plus basses sont presque superposées. Le tableau montre que **la baisse de la résistance explique presque tout le gain** avec ces réglages.

### 5. Comparaison et solutions CEM

Dans les deux laboratoires, on garde la même excitation entre les essais. On divise les paramètres étudiés par deux pour comparer leurs effets. **Les 50 % sont une hypothèse de simulation. La réduction de la tension, elle, est calculée.**

En pratique, pour le couplage capacitif, on peut éloigner le câble du capteur du câble de puissance. Pour l’impédance commune, on peut séparer les chemins de retour de la puissance et de la commande quand le câblage le permet.

### 6. Conclusion

Les courbes nous ont permis de voir **quand la perturbation apparaît**, et les tableaux nous ont permis de comparer **l’effet de chaque modification**. Dans nos essais, les paramètres les plus influents étaient la **capacité mutuelle entre les câbles** et la **résistance du retour partagé**.

Merci pour votre attention. Nous sommes prêts à répondre à vos questions.