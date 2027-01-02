import type { SupportedLocale } from '../lib/i18n';
import type { AiProviderLogoId } from '../components/AiLogo.astro';

export interface CommandItem {
  readonly command: string;
  readonly summary: string;
}

export interface PillarItem {
  readonly icon: 'zap' | 'shield' | 'layers' | 'git-branch';
  readonly title: string;
  readonly description: string;
}

export interface WorkflowStepItem {
  readonly step: string;
  readonly title: string;
  readonly description: string;
}

export interface AudiencePanel {
  readonly label: string;
  readonly badge: string;
  readonly headline: string;
  readonly summary: string;
  readonly exampleLabel: string;
  readonly exampleQuote: string;
  readonly bullets: readonly string[];
}

export interface UiStrings {
  readonly siteTitle: string;
  readonly siteDescription: string;
  readonly tagline: string;
  readonly nav: {
    readonly home: string;
    readonly install: string;
    readonly assistants: string;
    readonly whyAmora: string;
    readonly commands: string;
    readonly docs: string;
    readonly github: string;
    readonly skipToContent: string;
    readonly openMenu: string;
    readonly closeMenu: string;
  };
  readonly controls: {
    readonly switchToDark: string;
    readonly switchToLight: string;
    readonly languageLabel: string;
    readonly osDetectedBadge: string;
    readonly copyCommand: string;
    readonly copied: string;
    readonly thenRun: string;
  };
  readonly loading: {
    readonly detecting: string;
    readonly redirecting: string;
    readonly chooseLanguage: string;
  };
  readonly hero: {
    readonly eyebrow: string;
    readonly headline: string;
    readonly subheadline: string;
    readonly primaryCta: string;
    readonly secondaryCta: string;
    readonly mascotAlt: string;
  };
  readonly audience: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly nonDev: AudiencePanel;
    readonly dev: AudiencePanel;
    readonly identicalFooter: string;
  };
  readonly pillars: {
    readonly eyebrow: string;
    readonly title: string;
    readonly items: readonly PillarItem[];
  };
  readonly workflow: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly steps: readonly WorkflowStepItem[];
  };
  readonly commandsSection: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly items: readonly CommandItem[];
    readonly fullRefCta: string;
  };
  readonly assistantsSection: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly modelFreedomNote: string;
  };
  readonly ctaSection: {
    readonly title: string;
    readonly subtitle: string;
    readonly docsButton: string;
    readonly githubButton: string;
  };
  readonly docs: {
    readonly sidebarTitle: string;
    readonly onThisPage: string;
    readonly previous: string;
    readonly next: string;
    readonly searchPlaceholder: string;
    readonly searchLabel: string;
    readonly searchEmpty: string;
    readonly searchPrompt: string;
    readonly searchShortcutHint: string;
    readonly overviewLabel: string;
    readonly chapterPrefix: string;
    readonly versionLabel: string;
    readonly latestBadge: string;
  };
  readonly footer: {
    readonly builtFor: string;
    readonly license: string;
    readonly docsLink: string;
    readonly githubLink: string;
    readonly securityLink: string;
  };
}

export interface ConnectedAssistant {
  readonly id: AiProviderLogoId;
  readonly name: string;
  readonly vendor: string;
  readonly format: string;
}

export const CONNECTED_ASSISTANTS: readonly ConnectedAssistant[] = [
  { id: 'claude', name: 'Claude Code', vendor: 'Anthropic', format: '~/.claude/commands/' },
  { id: 'codex', name: 'OpenAI Codex', vendor: 'OpenAI', format: '~/.codex/prompts/' },
  { id: 'antigravity', name: 'Google Antigravity', vendor: 'Google', format: '~/.gemini/config/skills/' },
  { id: 'cursor', name: 'Cursor', vendor: 'Anysphere', format: '~/.cursor/commands/' },
  { id: 'windsurf', name: 'Windsurf', vendor: 'Codeium', format: '~/.codeium/windsurf/' },
  { id: 'opencode', name: 'OpenCode', vendor: 'Anomaly', format: '~/.config/opencode/' },
  { id: 'copilot', name: 'GitHub Copilot', vendor: 'GitHub', format: '~/.copilot/skills/' },
  { id: 'roo', name: 'Roo Code', vendor: 'Roo Code', format: '~/.roo/commands/' },
  { id: 'cline', name: 'Cline', vendor: 'Cline', format: '~/.cline/workflows/' },
];

export const UI_STRINGS: Readonly<Record<SupportedLocale, UiStrings>> = {
  'en-us': {
    siteTitle: "Amora — A developer's best friend.",
    siteDescription:
      'Serious software engineering for everyone building with AI. Switch AI assistants mid-task, enforce real security and testing automatically, and keep every repository spotless.',
    tagline: "A developer's best friend.",
    nav: {
      home: 'Home',
      install: 'Install',
      assistants: 'AI Assistants',
      whyAmora: 'Why Amora',
      commands: 'Commands',
      docs: 'Docs',
      github: 'GitHub',
      skipToContent: 'Skip to main content',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
    },
    controls: {
      switchToDark: 'Switch to dark theme',
      switchToLight: 'Switch to light theme',
      languageLabel: 'Select language',
      osDetectedBadge: 'Recommended for your OS',
      copyCommand: 'Copy command',
      copied: 'Copied',
      thenRun: 'Then open a new terminal and run',
    },
    loading: {
      detecting: 'Detecting your language preferences…',
      redirecting: 'Opening Amora in your language',
      chooseLanguage: 'Choose language directly',
    },
    hero: {
      eyebrow: 'Deterministic Engineering · Any AI Assistant',
      headline: 'Serious software engineering for everyone building with AI.',
      subheadline:
        'Personalize how your AI communicates, switch assistants mid-task without losing progress, enforce real security and tests automatically, and keep every repository clean.',
      primaryCta: 'Read the Docs',
      secondaryCta: 'Install in 1 Command',
      mascotAlt: 'Amora dapple dachshund mascot looking friendly',
    },
    audience: {
      eyebrow: 'Two Voices · One Quality Bar',
      title: 'Built for both first-time builders and senior engineers',
      subtitle:
        'Choose how Amora speaks with you — plain human language or direct engineering precision — while enforcing the exact same production-grade rigor underneath.',
      nonDev: {
        label: 'Non-developer',
        badge: 'Plain language · Zero jargon',
        headline: 'Understand every decision without drowning in terminal or Git jargon.',
        summary:
          'Amora explains consequences clearly, confirms plans visually before touching files, and lets you inspect previews before saving.',
        exampleLabel: 'Same security decision in chat',
        exampleQuote:
          '"Who should be able to invite people to this app? Restricting invites to admins prevents unauthorized access, and I will test that rule automatically."',
        bullets: [
          'Human-friendly plans before any file is modified',
          'Optional screenshots or local preview before finishing',
          'Automatic local version safety with optional GitHub/GitLab setup',
        ],
      },
      dev: {
        label: 'Developer',
        badge: 'High-signal · Architecture & tests',
        headline: 'Review blast radius, contracts, selective test tiers, and clean diffs.',
        summary:
          'Skip verbose hand-holding and move straight through wave-ordered execution, isolated branches, zero-warning gates, and verifiable ADRs.',
        exampleLabel: 'Same security decision in chat',
        exampleQuote:
          '"Enforcing admin-only RBAC on POST /invitations, recording the contract in the domain ADR, and adding unit + negative 403 tests under the affected tier."',
        bullets: [
          'Wave-ordered plans with Given / When / Then acceptance criteria',
          'Latest stable LTS/STS stacks, 0 warnings, and diff-scoped security scans',
          'Clean en-US code, Conventional Commits, and zero repo clutter',
        ],
      },
      identicalFooter:
        'Under the hood, both profiles get the exact same testing, security scanning, official technical curation, and clean repository guarantees.',
    },
    pillars: {
      eyebrow: 'Out of the Box',
      title: 'Deterministic safety meets AI reasoning',
      items: [
        {
          icon: 'zap',
          title: 'Cross-AI Session Continuity',
          description:
            'Hit a quota limit in one AI assistant and pick up the exact next task in another using claim-once locks and 8 KB secret-sanitized handoffs.',
        },
        {
          icon: 'shield',
          title: 'Multi-Layer Security by Default',
          description:
            'Curates official references through static zero-execution scans and provisions up to 5 security scanners on demand proportional to your repo.',
        },
        {
          icon: 'layers',
          title: 'Fast Selective Test Tiers',
          description:
            'Runs fast unit/static checks per wave, affected suites + smoke tests before finishing, and full cross-OS verification when shared layers change.',
        },
        {
          icon: 'git-branch',
          title: 'Zero Repository Clutter',
          description:
            'Ephemeral sessions, checkpoints, and local indexes live outside your repo and vanish on finish. Your repository keeps only concrete final code and docs.',
        },
      ],
    },
    workflow: {
      eyebrow: 'Plan Big, Execute Small',
      title: 'How every delivery stays calm and verified',
      subtitle:
        'Five predictable stages turn open-ended prompts into verified commits without leaving temporary debris behind.',
      steps: [
        {
          step: '01',
          title: 'Align briefly',
          description: 'Concise questions tailored to your profile, skipping everything already clear from context.',
        },
        {
          step: '02',
          title: 'Approve one visual plan',
          description: 'Review scope, architecture, acceptance criteria, and optional visual review before any edit.',
        },
        {
          step: '03',
          title: 'Execute in isolation',
          description: 'Autonomous wave-by-wave delivery in an isolated branch with fast verification and checkpoints.',
        },
        {
          step: '04',
          title: 'Verify independently',
          description: 'Clean-context audit of the full diff, selective tests, security scanners, and UI/a11y craft.',
        },
        {
          step: '05',
          title: 'Deliver spotless results',
          description: 'Updates living docs, finishes Git cleanly per policy, and removes temporary session state.',
        },
      ],
    },
    commandsSection: {
      eyebrow: '8 Single-Scope Slash Commands',
      title: 'Every command does one job cleanly',
      subtitle:
        'Amora registers exclusively 8 canonical commands across your AI assistants — never cluttering your autocomplete with internal skills.',
      items: [
        { command: '/amora', summary: 'Read-only dashboard: project summary, backlog counts, active sessions, or recent projects.' },
        { command: '/amora-project', summary: 'Start a greenfield project with latest LTS/STS stack or adopt an existing repo read-only.' },
        { command: '/amora-work', summary: 'Create, change, or remove a feature, run a technical task, or diagnose and fix a bug.' },
        { command: '/amora-backlog', summary: 'List, add, edit, remove, or launch execution from planned features, tasks, and fixes.' },
        { command: '/amora-session', summary: 'Inspect, resume across any AI assistant, or discard an unfinished work session.' },
        { command: '/amora-audit', summary: 'Run a read-only security, architecture, and quality audit surfacing prioritized findings.' },
        { command: '/amora-update', summary: 'Review stack versions, apply stable LTS/STS updates, and refresh official guides.' },
        { command: '/amora-config', summary: 'Configure global language, communication profile, explanation style, autonomy, and Git policy.' },
      ],
      fullRefCta: 'Explore full command reference',
    },
    assistantsSection: {
      eyebrow: '9 Connected AI Assistants',
      title: 'Bring the AI assistant and model you love',
      subtitle:
        'Amora automatically detects, connects, and keeps all 9 Tier-1 coding assistants synchronized — with full freedom to switch tools or models anytime.',
      modelFreedomNote:
        'Zero model lock-in: pick any model directly inside your assistant, and run `amora` in any terminal for diagnostics and updates.',
    },
    ctaSection: {
      title: 'Ready to build with calm engineering rigor?',
      subtitle: 'Read the full 8-chapter technical guide or inspect the open-source repository on GitHub.',
      docsButton: 'Open Documentation',
      githubButton: 'View on GitHub',
    },
    docs: {
      sidebarTitle: 'Documentation',
      onThisPage: 'On this page',
      previous: 'Previous',
      next: 'Next',
      searchPlaceholder: 'Search documentation…',
      searchLabel: 'Search docs',
      searchEmpty: 'No matching sections found.',
      searchPrompt: 'Type to search across all chapters and commands.',
      searchShortcutHint: '⌘K',
      overviewLabel: 'Overview',
      chapterPrefix: 'Chapter',
      versionLabel: 'Version',
      latestBadge: 'latest',
    },
    footer: {
      builtFor: 'Open-source deterministic engineering companion for AI coding assistants.',
      license: 'MIT License',
      docsLink: 'Documentation',
      githubLink: 'GitHub Repository',
      securityLink: 'Security & Invariants',
    },
  },
  'pt-br': {
    siteTitle: 'Amora — A melhor amiga de quem desenvolve.',
    siteDescription:
      'Engenharia de software séria para todas as pessoas construindo com IA. Troque de assistente no meio da tarefa sem perder contexto, garanta segurança e testes reais e mantenha cada repositório impecável.',
    tagline: 'A melhor amiga de quem desenvolve.',
    nav: {
      home: 'Início',
      install: 'Instalar',
      assistants: 'Assistentes de IA',
      whyAmora: 'Por que Amora',
      commands: 'Comandos',
      docs: 'Docs',
      github: 'GitHub',
      skipToContent: 'Ir para o conteúdo principal',
      openMenu: 'Abrir menu de navegação',
      closeMenu: 'Fechar menu de navegação',
    },
    controls: {
      switchToDark: 'Mudar para tema escuro',
      switchToLight: 'Mudar para tema claro',
      languageLabel: 'Selecionar idioma',
      osDetectedBadge: 'Recomendado para seu sistema',
      copyCommand: 'Copiar comando',
      copied: 'Copiado',
      thenRun: 'Depois abra um novo terminal e rode',
    },
    loading: {
      detecting: 'Identificando seu idioma preferido…',
      redirecting: 'Abrindo a Amora no seu idioma',
      chooseLanguage: 'Escolher idioma diretamente',
    },
    hero: {
      eyebrow: 'Engenharia Determinística · Qualquer Assistente de IA',
      headline: 'Engenharia de software séria para todas as pessoas construindo com IA.',
      subheadline:
        'Personalize como a IA se comunica, troque de assistente no meio da entrega sem perder progresso, aplique segurança e testes reais automaticamente e mantenha o repositório limpo.',
      primaryCta: 'Ler a Documentação',
      secondaryCta: 'Instalar em 1 Comando',
      mascotAlt: 'Mascote Amora, dachshund arlequim simpática',
    },
    audience: {
      eyebrow: 'Duas Vozes · Uma Régua de Qualidade',
      title: 'Feita para quem está começando e para engenharia sênior',
      subtitle:
        'Escolha como a Amora conversa com você — linguagem simples do dia a dia ou precisão técnica direta — mantendo exatamente o mesmo rigor de produção por baixo dos panos.',
      nonDev: {
        label: 'Não desenvolvedor',
        badge: 'Linguagem simples · Sem jargões',
        headline: 'Entenda cada decisão sem se perder em jargões de terminal ou Git.',
        summary:
          'A Amora explica consequências em linguagem clara, confirma planos visualmente antes de editar arquivos e permite revisar tudo antes de finalizar.',
        exampleLabel: 'Mesma decisão de segurança no chat',
        exampleQuote:
          '“Quem pode convidar pessoas para este aplicativo? Restringir convites a administradores evita acessos não autorizados, e vou testar essa regra automaticamente.”',
        bullets: [
          'Planos humanos e claros antes de alterar qualquer arquivo',
          'Capturas de tela ou preview local opcional antes de concluir',
          'Proteção de versões automática com conexão guiada ao GitHub ou GitLab',
        ],
      },
      dev: {
        label: 'Desenvolvedor',
        badge: 'Alto sinal · Arquitetura e testes',
        headline: 'Revise impacto, contratos, tiers seletivos de teste e diffs limpos.',
        summary:
          'Sem rodeios: execução em ondas isoladas, política estrita de zero warnings, scanners de segurança sob demanda e ADRs versionados.',
        exampleLabel: 'Mesma decisão de segurança no chat',
        exampleQuote:
          '“Aplicando RBAC somente-admin em POST /invitations, registrando o contrato na ADR de domínio e adicionando testes unitários + 403 negativo no tier affected.”',
        bullets: [
          'Planos em ondas com critérios verificáveis Given / When / Then',
          'Stacks estáveis mais recentes (LTS/STS), 0 warnings e segurança por diff',
          'Código limpo em inglês, Conventional Commits e zero lixo no repositório',
        ],
      },
      identicalFooter:
        'Por baixo dos panos, ambos os perfis recebem exatamente os mesmos testes, verificações de segurança, referências oficiais curadas e higiene de repositório.',
    },
    pillars: {
      eyebrow: 'Pronto de Fábrica',
      title: 'Segurança determinística aliada ao raciocínio da IA',
      items: [
        {
          icon: 'zap',
          title: 'Continuidade entre Assistentes de IA',
          description:
            'Atingiu o limite de uso em uma IA? Retome exatamente da próxima tarefa em outro assistente com travas seguras e handoffs sanitizados de até 8 KB.',
        },
        {
          icon: 'shield',
          title: 'Segurança em Múltiplas Camadas',
          description:
            'Cura referências oficiais com análise estática sem execução e provisiona até 5 scanners de segurança sob demanda conforme o perfil do repositório.',
        },
        {
          icon: 'layers',
          title: 'Tiers Seletivos de Teste',
          description:
            'Executa checagens rápidas por onda, suítes afetadas + smoke tests na verificação independente e validação completa quando camadas compartilhadas mudam.',
        },
        {
          icon: 'git-branch',
          title: 'Zero Poluição no Repositório',
          description:
            'Sessões temporárias, checkpoints e índices locais ficam fora do repositório e somem ao finalizar. O repo guarda apenas código final e documentação viva.',
        },
      ],
    },
    workflow: {
      eyebrow: 'Planejar Grande, Executar Pequeno',
      title: 'Como toda entrega permanece calma e verificada',
      subtitle:
        'Cinco etapas previsíveis transformam ideias abertas em commits verificados sem deixar rascunhos pelo caminho.',
      steps: [
        {
          step: '01',
          title: 'Alinhar rapidamente',
          description: 'Perguntas objetivas adaptadas ao seu perfil, pulando tudo o que já está claro.',
        },
        {
          step: '02',
          title: 'Aprovar um plano visual',
          description: 'Revise escopo, arquitetura, critérios de aceite e revisão visual antes de qualquer edição.',
        },
        {
          step: '03',
          title: 'Executar isoladamente',
          description: 'Entrega autônoma onda por onda em branch isolada com verificação rápida e checkpoints.',
        },
        {
          step: '04',
          title: 'Verificar com independência',
          description: 'Auditoria limpa do diff completo, testes seletivos, scanners de segurança e revisão de UI/a11y.',
        },
        {
          step: '05',
          title: 'Entregar impecável',
          description: 'Atualiza docs vivas, finaliza o Git conforme sua política e remove todo estado temporário.',
        },
      ],
    },
    commandsSection: {
      eyebrow: '8 Comandos de Escopo Único',
      title: 'Cada comando faz uma única coisa muito bem',
      subtitle:
        'A Amora registra exclusivamente 8 comandos canônicos nos seus assistentes de IA — sem poluir o menu com habilidades internas.',
      items: [
        { command: '/amora', summary: 'Painel somente leitura: resumo do projeto, contagens de backlog, sessões ativas ou projetos recentes.' },
        { command: '/amora-project', summary: 'Cria um projeto do zero com stack LTS/STS mais recente ou adapta um repositório existente sem alterar código.' },
        { command: '/amora-work', summary: 'Cria, altera ou remove uma feature, executa uma tarefa técnica ou diagnostica e corrige um bug.' },
        { command: '/amora-backlog', summary: 'Lista, adiciona, edita, remove ou inicia a execução de features, tasks e fixes planejados.' },
        { command: '/amora-session', summary: 'Inspeciona, retoma em qualquer assistente de IA ou descarta uma sessão em andamento.' },
        { command: '/amora-audit', summary: 'Auditoria somente leitura de segurança, arquitetura e qualidade com achados priorizados.' },
        { command: '/amora-update', summary: 'Revisa versões da stack, aplica atualizações estáveis LTS/STS e atualiza referências oficiais.' },
        { command: '/amora-config', summary: 'Ajusta idioma global, perfil de comunicação, estilo de explicação, autonomia e política de Git.' },
      ],
      fullRefCta: 'Ver referência completa dos comandos',
    },
    assistantsSection: {
      eyebrow: '9 Assistentes de IA Conectados',
      title: 'Use o assistente e o modelo que preferir',
      subtitle:
        'A Amora detecta, conecta e sincroniza automaticamente os 9 principais assistentes de código — com liberdade total para alternar entre ferramentas ou modelos.',
      modelFreedomNote:
        'Zero aprisionamento de modelo: escolha qualquer modelo dentro do seu assistente e rode `amora` no terminal para diagnósticos e atualizações.',
    },
    ctaSection: {
      title: 'Pronto para construir com engenharia serena e confiável?',
      subtitle: 'Leia o guia técnico completo em 8 capítulos ou explore o repositório open-source no GitHub.',
      docsButton: 'Abrir Documentação',
      githubButton: 'Ver no GitHub',
    },
    docs: {
      sidebarTitle: 'Documentação',
      onThisPage: 'Nesta página',
      previous: 'Anterior',
      next: 'Próximo',
      searchPlaceholder: 'Buscar na documentação…',
      searchLabel: 'Buscar docs',
      searchEmpty: 'Nenhum resultado encontrado.',
      searchPrompt: 'Digite para buscar em todos os capítulos e comandos.',
      searchShortcutHint: '⌘K',
      overviewLabel: 'Visão Geral',
      chapterPrefix: 'Capítulo',
      versionLabel: 'Versão',
      latestBadge: 'atual',
    },
    footer: {
      builtFor: 'Companheira open-source de engenharia determinística para assistentes de código com IA.',
      license: 'Licença MIT',
      docsLink: 'Documentação',
      githubLink: 'Repositório no GitHub',
      securityLink: 'Segurança e Invariantes',
    },
  },
  es: {
    siteTitle: 'Amora — La mejor amiga de quien desarrolla.',
    siteDescription:
      'Ingeniería de software seria para todas las personas que construyen con IA. Cambia de asistente a mitad de tarea sin perder contexto, aplica seguridad y pruebas reales y mantén cada repositorio impecable.',
    tagline: 'La mejor amiga de quien desarrolla.',
    nav: {
      home: 'Inicio',
      install: 'Instalar',
      assistants: 'Asistentes de IA',
      whyAmora: 'Por qué Amora',
      commands: 'Comandos',
      docs: 'Docs',
      github: 'GitHub',
      skipToContent: 'Ir al contenido principal',
      openMenu: 'Abrir menú de navegación',
      closeMenu: 'Cerrar menú de navegación',
    },
    controls: {
      switchToDark: 'Cambiar a tema oscuro',
      switchToLight: 'Cambiar a tema claro',
      languageLabel: 'Seleccionar idioma',
      osDetectedBadge: 'Recomendado para tu sistema',
      copyCommand: 'Copiar comando',
      copied: 'Copiado',
      thenRun: 'Luego abre una nueva terminal y ejecuta',
    },
    loading: {
      detecting: 'Detectando tu idioma preferido…',
      redirecting: 'Abriendo Amora en tu idioma',
      chooseLanguage: 'Elegir idioma directamente',
    },
    hero: {
      eyebrow: 'Ingeniería Determinista · Cualquier Asistente de IA',
      headline: 'Ingeniería de software seria para todas las personas que construyen con IA.',
      subheadline:
        'Personaliza cómo se comunica tu IA, cambia de asistente a mitad de entrega sin perder progreso, aplica seguridad y pruebas reales automáticamente y mantén cada repositorio limpio.',
      primaryCta: 'Leer Documentación',
      secondaryCta: 'Instalar en 1 Comando',
      mascotAlt: 'Mascota Amora, dachshund arlequín amigable',
    },
    audience: {
      eyebrow: 'Dos Voces · Un Solo Estándar de Calidad',
      title: 'Diseñada para quienes empiezan y para ingeniería sénior',
      subtitle:
        'Elige cómo te habla Amora — lenguaje claro cotidiano o precisión técnica directa — aplicando exactamente el mismo rigor de producción por debajo.',
      nonDev: {
        label: 'No desarrollador',
        badge: 'Lenguaje claro · Sin jerga',
        headline: 'Comprende cada decisión sin perderte en jerga de terminal o Git.',
        summary:
          'Amora explica consecuencias con claridad, confirma planes visualmente antes de tocar archivos y te permite revisar vistas previas antes de terminar.',
        exampleLabel: 'La misma decisión de seguridad en el chat',
        exampleQuote:
          '“¿Quién puede invitar personas a esta aplicación? Limitar las invitaciones a administradores evita accesos no autorizados, y probaré esa regla automáticamente.”',
        bullets: [
          'Planes claros y humanos antes de modificar cualquier archivo',
          'Capturas o vista previa local opcional antes de finalizar',
          'Resguardo automático de versiones con guía opcional para GitHub o GitLab',
        ],
      },
      dev: {
        label: 'Desarrollador',
        badge: 'Alta señal · Arquitectura y pruebas',
        headline: 'Revisa impacto, contratos, niveles selectivos de pruebas y diffs limpios.',
        summary:
          'Sin rodeos: ejecución por oleadas en ramas aisladas, política estricta de cero warnings, escáneres de seguridad bajo demanda y ADRs versionados.',
        exampleLabel: 'La misma decisión de seguridad en el chat',
        exampleQuote:
          '“Aplicando RBAC solo-admin en POST /invitations, registrando el contrato en el ADR de dominio y agregando pruebas unitarias + 403 negativo en el nivel affected.”',
        bullets: [
          'Planes por oleadas con criterios verificables Given / When / Then',
          'Stacks estables más recientes (LTS/STS), 0 warnings y seguridad por diff',
          'Código limpio en inglés, Conventional Commits y cero basura en el repositorio',
        ],
      },
      identicalFooter:
        'Por debajo, ambos perfiles reciben exactamente las mismas pruebas, escaneos de seguridad, referencias oficiales curadas e higiene de repositorio.',
    },
    pillars: {
      eyebrow: 'Listo desde el Primer Día',
      title: 'Seguridad determinista unida al razonamiento de la IA',
      items: [
        {
          icon: 'zap',
          title: 'Continuidad entre Asistentes de IA',
          description:
            'Si llegas al límite de cuota en un asistente, continúa exactamente desde la siguiente tarea en otro con bloqueos seguros y handoffs sanitizados de 8 KB.',
        },
        {
          icon: 'shield',
          title: 'Seguridad Multicapa por Defecto',
          description:
            'Cura referencias oficiales mediante análisis estático sin ejecución y aprovisiona hasta 5 escáneres de seguridad bajo demanda según tu repositorio.',
        },
        {
          icon: 'layers',
          title: 'Niveles Selectivos de Pruebas',
          description:
            'Ejecuta comprobaciones rápidas por oleada, suites afectadas + smoke tests al verificar y validación completa cuando cambian capas compartidas.',
        },
        {
          icon: 'git-branch',
          title: 'Cero Desorden en el Repositorio',
          description:
            'Sesiones temporales, checkpoints e índices locales viven fuera del repo y desaparecen al finalizar. Tu repositorio conserva solo código final y docs vivas.',
        },
      ],
    },
    workflow: {
      eyebrow: 'Planifica en Grande, Ejecuta en Pequeño',
      title: 'Cómo cada entrega se mantiene serena y verificada',
      subtitle:
        'Cinco etapas predecibles transforman ideas abiertas en commits verificados sin dejar residuos temporales.',
      steps: [
        {
          step: '01',
          title: 'Alinear brevemente',
          description: 'Preguntas concisas adaptadas a tu perfil, omitiendo lo que ya está claro.',
        },
        {
          step: '02',
          title: 'Aprobar un plan visual',
          description: 'Revisa alcance, arquitectura, criterios de aceptación y vista previa antes de editar.',
        },
        {
          step: '03',
          title: 'Ejecutar en aislamiento',
          description: 'Entrega autónoma oleada por oleada en rama aislada con verificación rápida y checkpoints.',
        },
        {
          step: '04',
          title: 'Verificar con independencia',
          description: 'Auditoría limpia del diff completo, pruebas selectivas, escáneres de seguridad y revisión UI/a11y.',
        },
        {
          step: '05',
          title: 'Entregar sin residuos',
          description: 'Actualiza la documentación viva, finaliza Git según tu política y limpia el estado temporal.',
        },
      ],
    },
    commandsSection: {
      eyebrow: '8 Comandos de Alcance Único',
      title: 'Cada comando cumple una sola misión con precisión',
      subtitle:
        'Amora registra exclusivamente 8 comandos canónicos en tus asistentes de IA — sin ensuciar el menú con habilidades internas.',
      items: [
        { command: '/amora', summary: 'Panel de solo lectura: resumen del proyecto, conteo del backlog, sesiones activas o proyectos recientes.' },
        { command: '/amora-project', summary: 'Inicia un proyecto desde cero con stack LTS/STS reciente o adapta un repositorio existente en solo lectura.' },
        { command: '/amora-work', summary: 'Crea, modifica o elimina una funcionalidad, ejecuta una tarea técnica o diagnostica y corrige un fallo.' },
        { command: '/amora-backlog', summary: 'Lista, agrega, edita, elimina o inicia la ejecución de funcionalidades, tareas y correcciones planificadas.' },
        { command: '/amora-session', summary: 'Inspecciona, retoma desde cualquier asistente de IA o descarta una sesión sin terminar.' },
        { command: '/amora-audit', summary: 'Auditoría de solo lectura de seguridad, arquitectura y calidad con hallazgos priorizados.' },
        { command: '/amora-update', summary: 'Revisa versiones del stack, aplica actualizaciones estables LTS/STS y refresca guías oficiales.' },
        { command: '/amora-config', summary: 'Configura idioma global, perfil de comunicación, estilo de explicación, autonomía y política de Git.' },
      ],
      fullRefCta: 'Explorar referencia completa de comandos',
    },
    assistantsSection: {
      eyebrow: '9 Asistentes de IA Conectados',
      title: 'Usa el asistente y el modelo que prefieras',
      subtitle:
        'Amora detecta, conecta y sincroniza automáticamente los 9 principales asistentes de código — con total libertad para cambiar de herramienta o modelo.',
      modelFreedomNote:
        'Sin ataduras de modelo: elige cualquier modelo en tu asistente y ejecuta `amora` en cualquier terminal para diagnósticos y actualizaciones.',
    },
    ctaSection: {
      title: '¿Listo para construir con ingeniería serena y verificada?',
      subtitle: 'Lee la guía técnica completa de 8 capítulos o explora el repositorio open-source en GitHub.',
      docsButton: 'Abrir Documentación',
      githubButton: 'Ver en GitHub',
    },
    docs: {
      sidebarTitle: 'Documentación',
      onThisPage: 'En esta página',
      previous: 'Anterior',
      next: 'Siguiente',
      searchPlaceholder: 'Buscar en la documentación…',
      searchLabel: 'Buscar docs',
      searchEmpty: 'No se encontraron resultados.',
      searchPrompt: 'Escribe para buscar en todos los capítulos y comandos.',
      searchShortcutHint: '⌘K',
      overviewLabel: 'Resumen',
      chapterPrefix: 'Capítulo',
      versionLabel: 'Versión',
      latestBadge: 'actual',
    },
    footer: {
      builtFor: 'Compañera open-source de ingeniería determinista para asistentes de código con IA.',
      license: 'Licencia MIT',
      docsLink: 'Documentación',
      githubLink: 'Repositorio en GitHub',
      securityLink: 'Seguridad e Invariantes',
    },
  },
};
