# agent-skills

Des skills indépendants pour les agents de développement. Installe un skill sans
installer les autres. Chaque dossier contient ses instructions, ses ressources,
sa documentation et sa licence, et constitue aussi un plugin Claude Code autonome.

[English version](README.md)

| Skill | Utilité | Guide |
|---|---|---|
| `interactive-course` | Créer des cours interactifs sur tout sujet ou sa propre plateforme | [Utilisation et galerie de prompts](skills/interactive-course/README_FR.md) |
| `commit` | Proposer des messages Conventional Commits à partir du diff réel | [Utilisation](skills/commit/README.md) |

## Installer uniquement le skill souhaité

Avec la [CLI skills](https://github.com/vercel-labs/skills) :

```sh
# Uniquement le créateur de cours
npx skills add francky-d/agent-skills --skill interactive-course

# Ou uniquement l'assistant de commit
npx skills add francky-d/agent-skills --skill commit
```

Dans Claude Code, ajoute le marketplace une fois, puis choisis ton plugin :

```text
/plugin marketplace add francky-d/agent-skills
/plugin install interactive-course@francky-d
```

Pour le skill de commit, utilise plutôt `/plugin install commit@francky-d`.
Le marketplace référence des plugins indépendants : l'ajouter n'installe pas tous
les skills.

Tu peux également copier uniquement `skills/interactive-course/` ou uniquement
`skills/commit/` dans le dossier de skills reconnu par ton agent. Par exemple,
dans `.claude/skills/` du projet pour Claude Code. Les deux skills n'ont aucun
moteur partagé entre eux.

**Ancien plugin combiné :** si tu avais installé `agent-skills@francky-d`, il est
remplacé par les deux plugins individuels. Désinstalle cet ancien plugin et
installe uniquement ceux que tu souhaites. Les cours déjà générés sont des
fichiers du projet, indépendants du skill ; cette désinstallation ne les supprime pas.

## Archives individuelles

Le workflow manuel **Package individual skills** produit deux téléchargements
séparés, `interactive-course.zip` et `commit.zip`, sans publier de release.
Chaque archive contient uniquement le dossier autonome du skill concerné.
Tu peux aussi les construire localement avec la bibliothèque standard de Python :

```sh
python3 scripts/package-skills.py
```

Les archives vont dans `dist/`, ignoré par Git. Décompresse uniquement celle dont
tu as besoin et place son dossier dans l'emplacement de skills de ton agent.

## Exemples de prompts pour interactive-course

Le skill reproduit une méthode pédagogique, pas le catalogue de son auteur.
Choisis ton sujet et ton éventuel projet fil rouge, ou demande à l'agent d'en proposer un.

> **Débuter :** Apprends-moi la théorie musicale avec des analogies du quotidien,
> des schémas simples, des exercices courts et des quiz expliqués. Je veux composer
> une petite mélodie.

> **Partir de ses acquis :** Je développe en PHP. Apprends-moi Go en comparant
> types, interfaces et gestion des erreurs, et montre où mes habitudes ne se
> transposent pas. Propose un outil en ligne de commande et un plan progressif.

> **Utiliser une analogie familière :** Explique le trajet d'une requête web à
> partir de la livraison d'un colis. Montre les limites de l'analogie et anime les
> échanges uniquement si cela aide à comprendre.

> **Apprendre quelque chose d'utile :** Apprends-moi à construire un budget mensuel
> avec des enveloppes par catégorie, des montants fictifs et des exercices guidés.

> **Créer sa plateforme :** Crée ma plateforme de jardinage pour débutants.
> Propose des cours, un parcours et un potager comme éventuel fil rouge. Ajoute
> catalogue, quiz et progression locale, sans conserver les cours de démonstration.

La [galerie complète de prompts](skills/interactive-course/README_FR.md) couvre
également la photographie, la cuisine, Symfony depuis Laravel, les simulations
et l'enrichissement d'un cours existant. Une plateforme est statique, avec une
progression locale : elle ne comporte ni comptes utilisateurs ni paiement.

## Essayer la démonstration

Sers `skills/interactive-course/` en HTTP avec un serveur statique local. Ouvre
`index.html` pour la plateforme ou `courses/example-course/` pour la démo Git.
Ces exemples sont remplaçables ; tes cours peuvent porter sur tout autre sujet.

## Organisation du dépôt

```text
agent-skills/
├── .claude-plugin/marketplace.json  # référence deux plugins indépendants
├── skills/
│   ├── interactive-course/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── SKILL.md, README.md, README_FR.md, LICENSE
│   │   ├── shared/                 # moteur de cours embarqué
│   │   ├── site/                   # exemples de réglages et données à remplacer
│   │   ├── courses/                # template et démo remplaçable
│   │   ├── scripts/, references/
│   │   └── engine.version.json
│   └── commit/
│       ├── .claude-plugin/plugin.json
│       └── SKILL.md, README.md, LICENSE
└── scripts/package-skills.py
```

## Maintenance du skill de cours

`My-courses` reste la source de développement ; ce dépôt distribue le skill
exporté. Les évolutions du moteur se font à la source, sans maintenir une copie
corrigée séparément ici. Le bundle enregistre son commit source, son empreinte et
la présence éventuelle de modifications locales. Régénère-le après le commit
source avant de publier une version.

La CI vérifie le bundle et ses exemples. Le workflow manuel **Compare with course
skill upstream** distingue les écarts avec une référence source de la validité du
bundle existant. Les mises à jour des utilisateurs préservent `site/` et les cours.

MIT — voir [LICENSE](LICENSE).
