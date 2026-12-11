# interactive-course

Un skill pour transformer un sujet en cours interactif ou créer sa propre
plateforme de cours : analogies, explications progressives, schémas statiques ou
animés, exemples concrets, exercices et quiz. Programmation, finance, sciences,
musique, cuisine ou tout autre sujet enseignable.

Le skill fournit une méthode et un moteur réutilisable. Il n'impose ni les cours,
ni le catalogue, ni le projet fil rouge de son auteur. La démo Git est remplaçable.

[English version](README.md)

## Utilisation

Installe uniquement ce skill, sans le skill `commit` :

```sh
npx skills add francky-d/agent-skills --skill interactive-course
```

Ou dans Claude Code :

```text
/plugin marketplace add francky-d/agent-skills
/plugin install interactive-course@francky-d
```

Tu peux aussi utiliser l'archive individuelle `interactive-course.zip` ou copier
uniquement ce dossier. Son moteur, ses templates, sa licence et ses outils sont
embarqués ; aucun autre skill n'est nécessaire.

Installe ce dossier dans l'emplacement de skills reconnu par ton agent. Le dépôt
`francky-d/agent-skills` documente aussi les installations par CLI et plugin.
Demande ensuite le résultat souhaité en langage naturel ; si ton agent accepte
les invocations explicites, tu peux commencer par `$interactive-course`.

Indique ce que tu connais, ce que tu souhaites savoir faire, la langue et le
format attendu. L'agent précise les informations manquantes et propose un plan
avant de rédiger. Tu peux demander une simple leçon, un cours approfondi ou une
plateforme avec plusieurs parcours. Les exemples ci-dessous sont des prompts à
adapter, pas des contraintes sur les thèmes disponibles.

## Exemples de prompts

### Découvrir un sujet depuis zéro

> Utilise le skill interactive-course pour m'apprendre les bases de la théorie
> musicale. Je ne connais ni le solfège ni le vocabulaire. Mon objectif est de
> comprendre les accords et de composer une petite mélodie. Crée un cours en
> français avec des analogies du quotidien, des schémas simples, des exercices
> progressifs et des quiz expliqués. Commence par me proposer le plan.

### Apprendre à partir d'une compétence connue

> Je maîtrise Laravel et PHP et je veux apprendre Symfony. Construis un cours
> interactif en français qui part de mes acquis : routes, contrôleurs, injection
> de dépendances, ORM et sécurité. Explique les équivalences et les différences,
> avec des comparaisons côte à côte et des schémas du cycle d'une requête. Propose
> un petit projet fil rouge original, puis fais-le évoluer au fil des chapitres.
> Vérifie les versions enseignées et présente-moi le plan avant de rédiger.

### Passer de PHP à Go

> Je développe en PHP et je veux apprendre Go. Pars de ce que je connais pour
> expliquer les types, les structures, les méthodes, les interfaces et la gestion
> des erreurs. Montre où les habitudes PHP ne se transposent pas. Propose un outil
> en ligne de commande comme projet fil rouge, puis introduis la concurrence avec
> une analogie et un schéma animé. Je veux comprendre les choix, pas traduire du
> PHP ligne par ligne.

### Comprendre un budget avec des enveloppes

> Aide-moi à apprendre à construire un budget mensuel. Pars de l'idée d'enveloppes
> réservées au logement, aux courses, aux loisirs et aux imprévus. Utilise des
> montants fictifs, des tableaux simples et des exercices où une dépense change.
> Explique progressivement la différence entre dépense régulière, imprévu et
> épargne. Crée un petit cours interactif adapté à quelqu'un qui débute.

### Découvrir les réseaux avec la livraison de colis

> Je veux comprendre ce qui se passe quand j'ouvre une page web. Prends la livraison
> de colis comme point de départ pour expliquer adresses, itinéraires et échanges.
> Distingue clairement l'analogie du vrai fonctionnement d'Internet. Propose des
> schémas simples et une animation du trajet d'une requête, puis des quiz qui
> vérifient que je sais expliquer ce trajet avec mes propres mots.

### Apprendre la photographie depuis le dessin

> Je dessine et je comprends déjà la composition, les ombres et la perspective.
> Apprends-moi la photographie en partant de ces acquis. Introduis cadrage, lumière,
> ouverture, vitesse et sensibilité avec des exemples comparés et de petites
> missions réalisables avec un téléphone ou un appareil photo. Fais apparaître
> les différences entre dessiner une scène et la photographier.

### Progresser en cuisine avec un projet concret

> Je sais suivre une recette mais j'ai du mal à improviser. Crée un cours interactif
> pour apprendre les bases de l'assaisonnement, des cuissons et de l'organisation.
> Propose comme projet la préparation d'un repas simple de saison. Utilise des
> schémas, des comparaisons et des exercices d'observation ; garde les animations
> uniquement si elles expliquent une transformation difficile à voir autrement.

### Comprendre un ordinateur avec une analogie familière

> Explique-moi comment fonctionne un ordinateur en partant du fonctionnement
> d'une cuisine : les cuisiniers, le plan de travail, le garde-manger et les
> commandes. Je ne connais rien à l'informatique. Construis un cours interactif
> reliant cette analogie au processeur, à la mémoire, au stockage et au système
> d'exploitation. Montre les limites de chaque comparaison. Ajoute des schémas
> simples et une animation uniquement si elle aide à suivre l'exécution d'une
> tâche. Termine chaque chapitre par un quiz et une courte synthèse.

### Apprendre un sujet de finance sans prérequis

> Crée un cours interactif sur la lecture des états financiers d'une entreprise.
> Je sais gérer un budget personnel, mais je ne connais pas la comptabilité.
> Pars de ce que je connais pour expliquer bilan, compte de résultat et flux de
> trésorerie. Utilise une entreprise fictive comme étude de cas, des tableaux,
> des calculs guidés et des quiz d'interprétation. Pas de code nécessaire.

### Demander un projet fil rouge adapté

> Je veux apprendre les statistiques descriptives en français. Propose trois
> projets fil rouge adaptés à un débutant et explique ce que chacun permet
> d'apprendre. Après mon choix, construis le cours autour de ce projet : exemples
> cohérents d'un chapitre à l'autre, visualisations, exercices et corrections.
> Ne suppose pas qu'il s'agit d'un projet informatique.

### Explorer un mécanisme avec une simulation

> Apprends-moi les files d'attente et la saturation d'un service en partant d'un
> restaurant. Crée une simulation dans laquelle je peux modifier le nombre de
> serveurs et le rythme d'arrivée des clients. Explique ce qui change et pourquoi,
> précise que c'est un modèle simplifié, puis vérifie ma compréhension avec des
> questions sur les situations observées. Garde des schémas statiques pour les
> concepts qui n'ont pas besoin d'animation.

### Créer sa propre plateforme

> Utilise interactive-course pour créer ma plateforme d'apprentissage du jardinage.
> Mon public débute. Propose des cours et un parcours progressif sur les sols,
> les semis, l'arrosage et les saisons. Je veux un accueil, un catalogue, une
> navigation entre chapitres, des quiz, un thème clair/sombre et une progression
> locale. Propose comme fil rouge la création d'un petit potager, sans réutiliser
> les cours de démonstration. Valide avec moi le plan de la plateforme avant de
> rédiger les cours.

### Adapter ou enrichir un cours existant

> Relis ce cours et ajoute un chapitre sur les erreurs fréquentes. Conserve sa
> pédagogie et son niveau. Mets à jour le plan d'introduction, les liens, le quiz
> final et les métadonnées du catalogue. Vérifie le rendu sur téléphone et dans
> les deux thèmes ; indique les contrôles que tu n'as pas pu exécuter.

## Ce qui est généré

- Un cours autonome sous `courses/<sujet>/`, ou une plateforme avec accueil,
  catalogue, parcours, listes personnelles et tableau de bord.
- Un moteur partagé dans `shared/` ; tes réglages et tes données dans `site/`.
- Du contenu sous forme d'objets JavaScript : l'agent rédige les cours et le
  moteur produit l'interface.

Le site est statique, sans étape de build ni dépendance JavaScript d'exécution.
La progression est conservée dans le navigateur, sans compte utilisateur ni
synchronisation entre appareils. Les polices externes sont facultatives.

Sers le dossier généré en HTTP : l'ouverture directe par `file://` ne suffit pas.
Les outils de contrôle de contenu utilisent Node ; les contrôles par navigateur
et les aperçus de partage ont des prérequis facultatifs documentés dans le skill.

## Personnalisation et mises à jour

Choisis un `storageNamespace` unique dans `site/config.js`. Les thèmes, listes et
progressions de deux plateformes sur le même domaine restent ainsi séparés.
Modifie `site/courses.js` et `site/paths.js` pour tes propres contenus.
Un projet fil rouge est facultatif : choisis-le ou demande à l'agent de le proposer.

Une mise à jour du moteur ne doit pas écraser `site/`, tes cours ou tes pages
personnalisées. Voir [configuration et mises à jour](references/distribution.md).

MIT — voir [LICENSE](LICENSE).
