const DEFAULT_GLOSSARY = {
  ACM: {
    en: 'AWS Certificate Manager, a service for provisioning and managing TLS certificates.',
    fr: 'AWS Certificate Manager, service qui provisionne et gère des certificats TLS.',
  },
  ACID: {
    en: 'Atomicity, Consistency, Isolation, Durability: four guarantees expected from reliable database transactions.',
    fr: 'Atomicité, Cohérence, Isolation, Durabilité : quatre garanties attendues des transactions de base de données fiables.',
  },
  ACR: {
    en: 'Azure Container Registry, a private registry for storing container images in Azure.',
    fr: 'Azure Container Registry, registre privé pour stocker des images de conteneurs dans Azure.',
  },
  API: {
    en: 'Application Programming Interface: a contract that lets software systems communicate.',
    fr: 'Application Programming Interface : contrat qui permet à des logiciels de communiquer.',
  },
  ARN: {
    en: 'Amazon Resource Name: the unique identifier of an AWS resource.',
    fr: 'Amazon Resource Name : identifiant unique d’une ressource AWS.',
  },
  ASGI: {
    en: 'Asynchronous Server Gateway Interface, the Python standard interface for async web servers and apps.',
    fr: 'Asynchronous Server Gateway Interface, interface Python standard entre serveurs web asynchrones et applications.',
  },
  AWS: {
    en: 'Amazon Web Services, Amazon’s cloud computing platform.',
    fr: 'Amazon Web Services, plateforme cloud d’Amazon.',
  },
  AZ: {
    en: 'Availability Zone: an isolated datacenter area inside a cloud region.',
    fr: 'Availability Zone : zone de datacenter isolée dans une région cloud.',
  },
  CDN: {
    en: 'Content Delivery Network: distributed servers that cache and serve content close to users.',
    fr: 'Content Delivery Network : réseau de serveurs qui met du contenu en cache près des utilisateurs.',
  },
  CI: {
    en: 'Continuous Integration: automatically checking changes by building and testing them often.',
    fr: 'Continuous Integration : vérification automatique et fréquente des changements via build et tests.',
  },
  'CI/CD': {
    en: 'Continuous Integration and Continuous Delivery/Deployment: automated build, test, and release flow.',
    fr: 'Continuous Integration et Continuous Delivery/Deployment : chaîne automatisée de build, test et livraison.',
  },
  CLI: {
    en: 'Command-Line Interface: a tool controlled with terminal commands.',
    fr: 'Command-Line Interface : outil piloté avec des commandes dans le terminal.',
  },
  CORS: {
    en: 'Cross-Origin Resource Sharing: browser rules for allowing web pages to call another origin.',
    fr: 'Cross-Origin Resource Sharing : règles navigateur qui autorisent une page web à appeler une autre origine.',
  },
  CPU: {
    en: 'Central Processing Unit: the main processor that executes program instructions.',
    fr: 'Central Processing Unit : processeur principal qui exécute les instructions des programmes.',
  },
  CQRS: {
    en: 'Command Query Responsibility Segregation: separating write operations from read models.',
    fr: 'Command Query Responsibility Segregation : séparation entre opérations d’écriture et modèles de lecture.',
  },
  CRUD: {
    en: 'Create, Read, Update, Delete: the four basic operations for managing data.',
    fr: 'Create, Read, Update, Delete : les quatre opérations de base pour gérer des données.',
  },
  CSRF: {
    en: 'Cross-Site Request Forgery: an attack that makes a logged-in browser send an unwanted request.',
    fr: 'Cross-Site Request Forgery : attaque qui force un navigateur connecté à envoyer une requête non voulue.',
  },
  CSS: {
    en: 'Cascading Style Sheets: the language used to style web pages.',
    fr: 'Cascading Style Sheets : langage utilisé pour styliser les pages web.',
  },
  DB: {
    en: 'Database: an organized system for storing and querying data.',
    fr: 'Database : système organisé pour stocker et interroger des données.',
  },
  DDD: {
    en: 'Domain-Driven Design: modeling software around the business domain and its language.',
    fr: 'Domain-Driven Design : conception centrée sur le domaine métier et son langage.',
  },
  DDL: {
    en: 'Data Definition Language: SQL commands that define database structure, such as tables and indexes.',
    fr: 'Data Definition Language : commandes SQL qui définissent la structure, comme tables et index.',
  },
  DNS: {
    en: 'Domain Name System: the internet directory that maps names like example.com to addresses.',
    fr: 'Domain Name System : annuaire internet qui relie des noms comme example.com à des adresses.',
  },
  DRF: {
    en: 'Django REST Framework, a toolkit for building web APIs with Django.',
    fr: 'Django REST Framework, boîte à outils pour construire des API web avec Django.',
  },
  DTO: {
    en: 'Data Transfer Object: a simple object used to carry data between layers or systems.',
    fr: 'Data Transfer Object : objet simple utilisé pour transporter des données entre couches ou systèmes.',
  },
  ECR: {
    en: 'Elastic Container Registry, the AWS service for storing container images.',
    fr: 'Elastic Container Registry, service AWS pour stocker des images de conteneurs.',
  },
  ECS: {
    en: 'Elastic Container Service, an AWS service for running containers.',
    fr: 'Elastic Container Service, service AWS pour exécuter des conteneurs.',
  },
  EKS: {
    en: 'Elastic Kubernetes Service, AWS-managed Kubernetes.',
    fr: 'Elastic Kubernetes Service, Kubernetes managé par AWS.',
  },
  ETL: {
    en: 'Extract, Transform, Load: a data pipeline pattern for moving and preparing data.',
    fr: 'Extract, Transform, Load : pipeline qui extrait, transforme puis charge des données.',
  },
  FPM: {
    en: 'FastCGI Process Manager, the common process manager used to run PHP applications.',
    fr: 'FastCGI Process Manager, gestionnaire de processus courant pour exécuter des applications PHP.',
  },
  GCP: {
    en: 'Google Cloud Platform, Google’s cloud computing platform.',
    fr: 'Google Cloud Platform, plateforme cloud de Google.',
  },
  GPU: {
    en: 'Graphics Processing Unit: a processor optimized for parallel workloads such as graphics and AI.',
    fr: 'Graphics Processing Unit : processeur optimisé pour les tâches parallèles comme le graphisme et l’IA.',
  },
  GUI: {
    en: 'Graphical User Interface: an interface controlled with visual elements instead of commands only.',
    fr: 'Graphical User Interface : interface pilotée par éléments visuels plutôt que seulement par commandes.',
  },
  HCL: {
    en: 'HashiCorp Configuration Language, the configuration language used by tools such as Terraform.',
    fr: 'HashiCorp Configuration Language, langage de configuration utilisé par des outils comme Terraform.',
  },
  HTML: {
    en: 'HyperText Markup Language: the markup language that structures web pages.',
    fr: 'HyperText Markup Language : langage de balisage qui structure les pages web.',
  },
  HTTP: {
    en: 'HyperText Transfer Protocol: the request/response protocol used by the web.',
    fr: 'HyperText Transfer Protocol : protocole requête/réponse utilisé par le web.',
  },
  HTTPS: {
    en: 'HTTP over TLS: the encrypted version of HTTP.',
    fr: 'HTTP over TLS : version chiffrée de HTTP.',
  },
  IAM: {
    en: 'Identity and Access Management: policies, roles, and permissions that control access.',
    fr: 'Identity and Access Management : politiques, rôles et permissions qui contrôlent les accès.',
  },
  IP: {
    en: 'Internet Protocol: addressing and routing rules used to move packets across networks.',
    fr: 'Internet Protocol : règles d’adressage et de routage qui déplacent les paquets sur les réseaux.',
  },
  JS: {
    en: 'JavaScript, the programming language that runs in browsers and many servers.',
    fr: 'JavaScript, langage de programmation exécuté dans les navigateurs et sur de nombreux serveurs.',
  },
  JSON: {
    en: 'JavaScript Object Notation: a lightweight text format for structured data.',
    fr: 'JavaScript Object Notation : format texte léger pour données structurées.',
  },
  JWT: {
    en: 'JSON Web Token: a signed token format commonly used to represent authentication claims.',
    fr: 'JSON Web Token : format de jeton signé souvent utilisé pour représenter des informations d’authentification.',
  },
  LLM: {
    en: 'Large Language Model: an AI model trained to understand and generate text.',
    fr: 'Large Language Model : modèle d’IA entraîné à comprendre et générer du texte.',
  },
  MCP: {
    en: 'Model Context Protocol: a protocol for connecting AI assistants to external tools and context.',
    fr: 'Model Context Protocol : protocole qui connecte les assistants IA à des outils et contextes externes.',
  },
  NAT: {
    en: 'Network Address Translation: rewriting network addresses so private systems can reach other networks.',
    fr: 'Network Address Translation : réécriture d’adresses réseau pour connecter des systèmes privés à d’autres réseaux.',
  },
  OIDC: {
    en: 'OpenID Connect: an identity layer built on OAuth 2.0 for user sign-in.',
    fr: 'OpenID Connect : couche d’identité basée sur OAuth 2.0 pour connecter des utilisateurs.',
  },
  ORM: {
    en: 'Object-Relational Mapping: a layer that maps database rows to objects in code.',
    fr: 'Object-Relational Mapping : couche qui relie lignes de base de données et objets du code.',
  },
  OS: {
    en: 'Operating System: software that manages hardware, files, processes, memory, and permissions.',
    fr: 'Operating System : logiciel qui gère matériel, fichiers, processus, mémoire et permissions.',
  },
  PHP: {
    en: 'PHP Hypertext Preprocessor, a server-side programming language widely used for web apps.',
    fr: 'PHP Hypertext Preprocessor, langage serveur très utilisé pour les applications web.',
  },
  PR: {
    en: 'Pull Request: a proposed code change submitted for review before merging.',
    fr: 'Pull Request : proposition de modification de code soumise à revue avant fusion.',
  },
  PSR: {
    en: 'PHP Standards Recommendation: community standards for interoperable PHP code.',
    fr: 'PHP Standards Recommendation : standards communautaires pour du code PHP interopérable.',
  },
  RAM: {
    en: 'Random Access Memory: fast temporary memory used by running programs.',
    fr: 'Random Access Memory : mémoire temporaire rapide utilisée par les programmes en cours.',
  },
  RDS: {
    en: 'Relational Database Service, AWS’s managed relational database service.',
    fr: 'Relational Database Service, service AWS de bases de données relationnelles managées.',
  },
  REST: {
    en: 'Representational State Transfer: an architectural style for resource-oriented web APIs.',
    fr: 'Representational State Transfer : style d’architecture pour API web orientées ressources.',
  },
  S3: {
    en: 'Simple Storage Service, AWS’s object storage service.',
    fr: 'Simple Storage Service, service AWS de stockage objet.',
  },
  SDK: {
    en: 'Software Development Kit: libraries and tools for building with a platform or service.',
    fr: 'Software Development Kit : bibliothèques et outils pour développer avec une plateforme ou un service.',
  },
  SES: {
    en: 'Simple Email Service, AWS’s email sending service.',
    fr: 'Simple Email Service, service AWS d’envoi d’e-mails.',
  },
  SNS: {
    en: 'Simple Notification Service, AWS’s pub/sub notification service.',
    fr: 'Simple Notification Service, service AWS de notification pub/sub.',
  },
  SPA: {
    en: 'Single-Page Application: a web app that updates one page dynamically instead of loading full pages.',
    fr: 'Single-Page Application : application web qui met à jour une page dynamiquement sans rechargement complet.',
  },
  SQL: {
    en: 'Structured Query Language: the standard language for querying and changing relational databases.',
    fr: 'Structured Query Language : langage standard pour interroger et modifier des bases relationnelles.',
  },
  SQS: {
    en: 'Simple Queue Service, AWS’s managed message queue service.',
    fr: 'Simple Queue Service, service AWS de files de messages managées.',
  },
  SSH: {
    en: 'Secure Shell: an encrypted protocol for connecting to remote machines.',
    fr: 'Secure Shell : protocole chiffré pour se connecter à des machines distantes.',
  },
  SSL: {
    en: 'Secure Sockets Layer: the old name for the predecessor of TLS, still used informally.',
    fr: 'Secure Sockets Layer : ancien prédécesseur de TLS, terme encore utilisé informellement.',
  },
  SSO: {
    en: 'Single Sign-On: using one identity provider to sign in to multiple applications.',
    fr: 'Single Sign-On : connexion à plusieurs applications via un même fournisseur d’identité.',
  },
  TCP: {
    en: 'Transmission Control Protocol: a reliable, ordered transport protocol used by many network apps.',
    fr: 'Transmission Control Protocol : protocole de transport fiable et ordonné utilisé par de nombreuses apps réseau.',
  },
  TLS: {
    en: 'Transport Layer Security: the protocol that encrypts HTTPS and many secure connections.',
    fr: 'Transport Layer Security : protocole qui chiffre HTTPS et beaucoup de connexions sécurisées.',
  },
  TS: {
    en: 'TypeScript, a typed language that compiles to JavaScript.',
    fr: 'TypeScript, langage typé qui se compile en JavaScript.',
  },
  TTL: {
    en: 'Time To Live: how long cached data or a network packet remains valid.',
    fr: 'Time To Live : durée pendant laquelle une donnée en cache ou un paquet réseau reste valide.',
  },
  UDP: {
    en: 'User Datagram Protocol: a fast transport protocol without delivery guarantees.',
    fr: 'User Datagram Protocol : protocole de transport rapide sans garantie de livraison.',
  },
  UI: {
    en: 'User Interface: the visible part of software that people interact with.',
    fr: 'User Interface : partie visible d’un logiciel avec laquelle les utilisateurs interagissent.',
  },
  URL: {
    en: 'Uniform Resource Locator: the address of a resource on the web.',
    fr: 'Uniform Resource Locator : adresse d’une ressource sur le web.',
  },
  VM: {
    en: 'Virtual Machine: a software-emulated computer running on another machine.',
    fr: 'Virtual Machine : ordinateur émulé par logiciel sur une autre machine.',
  },
  VPC: {
    en: 'Virtual Private Cloud: an isolated private network inside a cloud provider.',
    fr: 'Virtual Private Cloud : réseau privé isolé chez un fournisseur cloud.',
  },
  WSGI: {
    en: 'Web Server Gateway Interface, the classic Python interface between web servers and apps.',
    fr: 'Web Server Gateway Interface, interface Python classique entre serveurs web et applications.',
  },
  XSS: {
    en: 'Cross-Site Scripting: an attack that injects script into pages viewed by other users.',
    fr: 'Cross-Site Scripting : attaque qui injecte du script dans des pages vues par d’autres utilisateurs.',
  },
  YAML: {
    en: 'YAML Ain’t Markup Language: a human-readable format often used for configuration.',
    fr: 'YAML Ain’t Markup Language : format lisible souvent utilisé pour la configuration.',
  },
};

const SKIP_SELECTOR = [
  'a',
  'abbr',
  'button',
  'code',
  'input',
  'kbd',
  'pre',
  'samp',
  'script',
  'select',
  'style',
  'svg',
  'textarea',
  '.glossary-term',
  '.sim-head',
  '.sim-caption',
  '.sim-metrics',
  '.sim-legend',
  '.sim-controls',
].join(',');

let tooltipId = 0;
let activeTerm = null;

export function enhanceGlossary(root, config = {}) {
  if (!root) return;

  const lang = normalizeLang(typeof config.lang === 'string' ? config.lang : config._activeLang);
  const glossary = buildGlossary(lang, config.glossary);
  const terms = Object.keys(glossary).sort((a, b) => b.length - a.length);
  if (!terms.length) return;

  const termPattern = terms.map(escapeRegExp).join('|');
  const regex = new RegExp(`(^|[^\\p{L}\\p{N}_])(${termPattern})(?=$|[^\\p{L}\\p{N}_])`, 'gu');
  const seen = new Set();

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !regex.test(node.nodeValue)) {
        regex.lastIndex = 0;
        return NodeFilter.FILTER_REJECT;
      }
      regex.lastIndex = 0;
      return shouldSkip(node.parentElement)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  textNodes.forEach((node) => annotateTextNode(node, regex, glossary, seen));
}

function buildGlossary(lang, custom = {}) {
  const glossary = {};

  Object.entries(DEFAULT_GLOSSARY).forEach(([term, definition]) => {
    glossary[term] = localizeDefinition(definition, lang);
  });

  Object.entries(custom || {}).forEach(([term, definition]) => {
    const normalizedTerm = String(term).trim();
    if (!normalizedTerm) return;
    const localized = localizeDefinition(definition, lang);
    if (localized) glossary[normalizedTerm] = localized;
  });

  return glossary;
}

function annotateTextNode(node, regex, glossary, seen) {
  const text = node.nodeValue;
  const fragment = document.createDocumentFragment();
  let cursor = 0;
  let changed = false;

  regex.lastIndex = 0;
  for (const match of text.matchAll(regex)) {
    const prefix = match[1] || '';
    const term = match[2];
    const termStart = match.index + prefix.length;
    const termEnd = termStart + term.length;

    if (seen.has(term) || !glossary[term]) continue;

    if (termStart > cursor) fragment.appendChild(document.createTextNode(text.slice(cursor, termStart)));
    fragment.appendChild(createTooltip(term, glossary[term]));
    seen.add(term);
    cursor = termEnd;
    changed = true;
  }

  if (!changed) return;
  if (cursor < text.length) fragment.appendChild(document.createTextNode(text.slice(cursor)));
  node.parentNode.replaceChild(fragment, node);
}

function createTooltip(term, definition) {
  const wrap = document.createElement('span');
  const id = `glossary-tip-${++tooltipId}`;
  wrap.className = 'glossary-term';
  wrap.tabIndex = 0;
  wrap.setAttribute('aria-describedby', id);
  wrap.setAttribute('aria-label', term);

  const abbr = document.createElement('abbr');
  abbr.textContent = term;
  wrap.appendChild(abbr);

  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('class', 'glossary-info');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('fill', 'none');
  icon.setAttribute('stroke', 'currentColor');
  icon.setAttribute('stroke-width', '2.4');
  icon.setAttribute('stroke-linecap', 'round');
  icon.setAttribute('stroke-linejoin', 'round');
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = '<circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path>';
  wrap.appendChild(icon);

  const tip = document.createElement('span');
  tip.id = id;
  tip.className = 'glossary-tooltip';
  tip.setAttribute('role', 'tooltip');
  tip.textContent = definition;
  wrap.appendChild(tip);

  const updateTooltipPosition = () => {
    requestAnimationFrame(() => {
      const triggerRect = wrap.getBoundingClientRect();
      const rect = tip.getBoundingClientRect();
      const margin = 12;
      const gap = 8;
      const halfWidth = rect.width / 2;
      const minLeft = margin + halfWidth;
      const maxLeft = window.innerWidth - margin - halfWidth;
      const preferredLeft = triggerRect.left + triggerRect.width / 2;
      const left = Math.min(Math.max(preferredLeft, minLeft), maxLeft);
      let top = triggerRect.top - rect.height - gap;

      if (top < margin) top = triggerRect.bottom + gap;
      if (top + rect.height > window.innerHeight - margin) {
        top = Math.max(margin, window.innerHeight - margin - rect.height);
      }

      tip.style.setProperty('--glossary-tooltip-left', `${Math.round(left)}px`);
      tip.style.setProperty('--glossary-tooltip-top', `${Math.round(top)}px`);
    });
  };

  const showTooltip = () => {
    if (activeTerm && activeTerm !== wrap) activeTerm.classList.remove('is-active');
    activeTerm = wrap;
    wrap.classList.add('is-active');
    updateTooltipPosition();
  };

  const hideTooltip = () => {
    if (activeTerm === wrap) activeTerm = null;
    wrap.classList.remove('is-active');
  };

  wrap.addEventListener('mouseenter', showTooltip);
  wrap.addEventListener('mouseleave', () => {
    if (document.activeElement !== wrap) hideTooltip();
  });
  wrap.addEventListener('focus', showTooltip);
  wrap.addEventListener('blur', hideTooltip);
  wrap.addEventListener('touchstart', showTooltip, { passive: true });

  return wrap;
}

function localizeDefinition(definition, lang) {
  if (typeof definition === 'string') return definition;
  if (!definition || typeof definition !== 'object') return '';
  return definition[lang] || definition.en || definition.fr || '';
}

function normalizeLang(lang = 'en') {
  return String(lang).toLowerCase().split('-')[0] || 'en';
}

function shouldSkip(el) {
  return !el || Boolean(el.closest(SKIP_SELECTOR));
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
