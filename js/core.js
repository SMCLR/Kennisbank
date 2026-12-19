/* Technical Reference - core (geen DOM, werkt in browser en Node) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KB = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SCHEMA = 'technical-reference/1';

  const CATEGORIES = [
    { id: 'windows', letter: 'A', title: 'Windows, clients en endpoints', description: 'Windows 10/11, CMD, PowerShell, schijfbeheer, BitLocker, rechten, logs, services, WSL 2 en beheer op afstand.' },
    { id: 'windows-server', letter: 'B', title: 'Windows Server en systeembeheer', description: 'Active Directory, FSMO, Kerberos, DNS, DHCP, GPO, WSUS, AD CS, DFS, RDS, Entra ID, M365 en Azure.' },
    { id: 'linux', letter: 'C', title: 'Linux', description: 'Bash, rechten/ACL, gebruikers, apt/dnf, systemd, SSH, netwerk, LVM/RAID, Nginx, Fail2ban, firewalls en logs.' },
    { id: 'netwerken', letter: 'D', title: 'Netwerken', description: 'OSI/TCP-IP, subnetting, IPv6, STP/LACP/HSRP, firewalls/DMZ, VPN, Wi-Fi, SNMP, QoS, MTU en packetanalyse.' },
    { id: 'virtualisatie', letter: 'E', title: 'Virtualisatie en infrastructuur', description: 'Hyper-V, VMware Workstation/vSphere, Proxmox VE, KVM, Docker, Kubernetes, iSCSI/SAN en RAID.' },
    { id: 'applicaties-databases', letter: 'F', title: 'Applicatiebeheer en databases', description: 'SQL (MySQL/MariaDB, PostgreSQL, SQL Server, SQLite), NoSQL, ERD, Docker, IIS, software-uitrol en REST.' },
    { id: 'automatisering', letter: 'G', title: 'Automatisering en scripting', description: 'PowerShell, Bash, Python, regex, Git, Ansible, Terraform, CI/CD, foutafhandeling en secrets.' },
    { id: 'security', letter: 'H', title: 'Security en incidentrespons', description: 'Principes, Zero Trust, firewalls, PKI/TLS, SPF/DKIM/DMARC, LAPS, SIEM/EDR, hardening, OWASP en incidentrespons.' },
    { id: 'servicedesk', letter: 'I', title: 'Servicedesk en troubleshooting', description: 'Diagnosepaden met beslismomenten, foutcodes, TOPdesk, ITIL 4, SLA/KPI, CMDB, kennisartikelen en documenteren.' },
    { id: 'ontwerp', letter: 'J', title: 'Ontwerp, documentatie en beheer', description: 'Netwerk- en IP-plannen, HA/SLA, cloudmodellen, OTAP, AVG/GDPR, TCO, BCP/DRP, risico\'s en overdracht.' },
    { id: 'cisco', letter: 'K', title: 'Cisco', description: 'Cisco IOS: switching, VLAN, STP, EtherChannel, routing, OSPF, HSRP, ACL, NAT, Port Security, IPv6 en troubleshooting.' },
    { id: 'oefenopdrachten', letter: 'M', title: 'Oefenopdrachten', description: 'Uitwerkbare IT-oefenopdrachten per categorie: opdracht, beoordelingscriteria en verwachte uitkomst.' },
    { id: 'studievertraging-uur', letter: 'N', title: 'Studievertraging-uur', description: '50 netwerkonderwerpen en 14 losse fout-zoeken oefeningen in zo simpel mogelijke eenvoudige taal, met interactieve oefeningen per onderwerp, plus 74 Nederlandse CCNA-cursusnotities met video\'s per dag.' }
  ];

  const WORKPROCESSES = [
    { code: 'B1-K1-W1', title: 'Handelt meldingen af', group: 'Basisdeel' },
    { code: 'B1-K1-W2', title: 'Instrueert gebruikers', group: 'Basisdeel' },
    { code: 'B1-K1-W3', title: 'Installeert, configureert en beheert gebruikersdevices', group: 'Basisdeel' },
    { code: 'B1-K2-W1', title: 'Installeert en configureert netwerk- en infrastructuuronderdelen', group: 'Basisdeel' },
    { code: 'B1-K2-W2', title: 'Beheert en monitort netwerk- en infrastructuuronderdelen', group: 'Basisdeel' },
    { code: 'B1-K3-W1', title: 'Adviseert over, installeert en configureert applicaties', group: 'Basisdeel' },
    { code: 'B1-K3-W2', title: 'Onderhoudt applicaties', group: 'Basisdeel' },
    { code: 'P2-K1-W1', title: 'Ontwerpt een informatievoorziening', group: 'Profieldeel Expert' },
    { code: 'P2-K1-W2', title: 'Automatiseert processen', group: 'Profieldeel Expert' },
    { code: 'P2-K1-W3', title: 'Beheert databases', group: 'Profieldeel Expert' },
    { code: 'P2-K2-W1', title: 'Geeft securityadvies en verbetert de security', group: 'Profieldeel Expert' },
    { code: 'P2-K2-W2', title: 'Reageert op security-incidenten', group: 'Profieldeel Expert' }
  ];

  const DIFFICULTIES = ['beginner', 'gemiddeld', 'gevorderd'];
  const VERIFICATION = {
    official: 'Gecontroleerd (officiële documentatie)',
    practice: 'Praktijkvoorbeeld',
    general: 'Algemene uitleg',
    unverified: 'Nog te verifiëren'
  };
  const KINDS = ['command', 'procedure', 'troubleshooting', 'reference', 'concept', 'script', 'template'];
  const KIND_LABELS = { command: 'Commando', procedure: 'Procedure', troubleshooting: 'Troubleshooting', reference: 'Naslag', concept: 'Uitleg', script: 'Script', template: 'Sjabloon' };
  const KNOWN_KEYS = ['id', 'title', 'slug', 'category', 'subcategory', 'description', 'content', 'commands', 'platform', 'version', 'difficulty', 'tech', 'tags', 'relatedArticles', 'workProcesses', 'rights', 'verification', 'kind', 'errorCodes', 'labs', 'sources', 'createdAt', 'updatedAt'];
  const LIMITS = { content: 200000, articles: 20000, file: 100 * 1024 * 1024 };

  /* ---------- tekst ---------- */
  function fold(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function slugify(s) { return fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80); }
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function clean(s, max) {
    return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max || 500);
  }

  /* ---------- syntax highlighting ---------- */
  const KW = {
    powershell: 'if|else|elseif|foreach|for|while|do|switch|function|param|return|try|catch|finally|throw|break|continue|in|begin|process|end|filter|exit|until',
    cmd: 'if|else|for|do|in|goto|call|set|echo|exit|not|exist|errorlevel|rem|setlocal|endlocal',
    bash: 'if|then|else|elif|fi|for|while|until|do|done|case|esac|function|in|return|exit|local|export|set|source|select',
    sql: 'select|from|where|insert|into|values|update|set|delete|create|alter|drop|table|database|index|view|join|inner|left|right|full|outer|on|group|by|order|having|as|and|or|not|null|is|in|like|between|distinct|limit|top|offset|fetch|next|rows|only|union|all|primary|key|foreign|references|constraint|unique|default|check|auto_increment|identity|begin|commit|rollback|transaction|grant|revoke|to|use|go|exec|if|exists|case|when|then|else|end|with|asc|desc|count|sum|avg|min|max|truncate|add|column|user|login|role|identified|privileges|flush|show|describe|explain|backup|restore|disk|rename|modify|change|cascade|restrict|start',
    python: 'def|class|if|elif|else|for|while|in|return|import|from|as|try|except|finally|raise|with|pass|break|continue|lambda|None|True|False|and|or|not|is',
    cisco: 'interface|ip|address|no|shutdown|vlan|name|switchport|mode|access|trunk|allowed|native|hostname|enable|secret|line|vty|console|login|local|transport|input|ssh|username|privilege|password|service|encryption|access-list|access-group|permit|deny|any|host|router|network|route|domain-name|crypto|key|generate|rsa|modulus|description|exit|end|configure|terminal|write|copy|running-config|startup-config|show|version|dhcp|pool|dns-server|excluded-address|banner|motd|spanning-tree|portfast|passive-interface|nat|inside|outside|source|overload|list|default-router|lease|in|out|range|add|remove|routing',
    json: 'true|false|null',
    yaml: 'true|false|null',
    ini: '', text: ''
  };
  const CI = { powershell: 1, cmd: 1, sql: 1, cisco: 1 };
  const ALIAS = { ps1: 'powershell', ps: 'powershell', pwsh: 'powershell', batch: 'cmd', bat: 'cmd', dos: 'cmd', sh: 'bash', shell: 'bash', zsh: 'bash', dockerfile: 'bash', mysql: 'sql', tsql: 'sql', mssql: 'sql', pgsql: 'sql', postgresql: 'sql', postgres: 'sql', sqlite: 'sql', py: 'python', yml: 'yaml', conf: 'ini', config: 'ini', cfg: 'ini', toml: 'ini', hcl: 'ini', terraform: 'ini', nginx: 'ini', apache: 'ini', systemd: 'ini', ios: 'cisco', plain: 'text', txt: 'text', xml: 'text', csv: 'text', diff: 'text', regex: 'text', console: 'text', '': 'text' };
  const rxCache = {};

  function normLang(l) { l = String(l || '').toLowerCase(); return ALIAS[l] !== undefined ? ALIAS[l] : l; }

  function getRx(lang) {
    if (lang in rxCache) return rxCache[lang];
    const r = [];
    const num = ['n', '\\b\\d+(?:\\.\\d+)*\\b'];
    const str = ['s', '"(?:[^"\\\\\\n]|\\\\.)*"|\'[^\'\\n]*\''];
    const kw = KW[lang] ? ['k', '\\b(?:' + KW[lang] + ')\\b'] : null;
    switch (lang) {
      case 'powershell':
        r.push(['c', '<#[\\s\\S]*?#>|#.*'], ['s', '"(?:[^"`\\n]|`.)*"|\'[^\'\\n]*\''], ['v', '\\$(?:\\{[^}\\n]+\\}|[\\w:?]+)'], ['m', '\\b[A-Z][a-z]+-[A-Z][A-Za-z]+\\b'], ['f', '(?<![\\w])-[A-Za-z][\\w-]*'], num, kw);
        break;
      case 'cmd':
        r.push(['c', '::.*|\\brem\\b.*'], str, ['v', '%[\\w:~,*]+%|%%?~?\\w'], ['f', '(?<![\\w/:\\\\.])\\/[A-Za-z?][\\w:-]*'], num, kw);
        break;
      case 'bash':
        r.push(['c', '(?<![\\w$])#.*'], str, ['v', '\\$(?:\\{[^}\\n]+\\}|\\w+|[@#?*!$])'], ['f', '(?<![\\w])--?[A-Za-z][\\w-]*'], num, kw);
        break;
      case 'sql':
        r.push(['c', '--.*|\\/\\*[\\s\\S]*?\\*\\/'], ['s', '\'(?:[^\'\\\\]|\\\\.|\'\')*\''], ['v', '@@?\\w+'], num, kw);
        break;
      case 'python':
        r.push(['c', '#.*'], ['s', '"""[\\s\\S]*?"""|"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\''], num, kw);
        break;
      case 'cisco':
        r.push(['c', '^[ \\t]*!.*'], num, kw);
        break;
      case 'json':
        r.push(['m', '"(?:[^"\\\\\\n]|\\\\.)*"(?=\\s*:)'], str, num, kw);
        break;
      case 'yaml':
        r.push(['c', '#.*'], str, num, kw);
        break;
      case 'ini':
        r.push(['c', '^[ \\t]*[#;].*'], str, num);
        break;
      default:
        rxCache[lang] = null; return null;
    }
    const src = r.filter(Boolean).map(function (p) { return '(?<' + p[0] + '>' + p[1] + ')'; }).join('|');
    rxCache[lang] = new RegExp(src, 'g' + (CI[lang] ? 'i' : '') + 'm');
    return rxCache[lang];
  }

  function highlight(code, lang) {
    lang = normLang(lang);
    const rx = getRx(lang);
    if (!rx) return escapeHtml(code);
    let out = '', last = 0, m;
    rx.lastIndex = 0;
    while ((m = rx.exec(code))) {
      if (m[0] === '') { rx.lastIndex++; continue; }
      out += escapeHtml(code.slice(last, m.index));
      let cls = '';
      for (const k in m.groups) { if (m.groups[k] !== undefined) { cls = k; break; } }
      out += '<span class="tok-' + cls + '">' + escapeHtml(m[0]) + '</span>';
      last = m.index + m[0].length;
    }
    return out + escapeHtml(code.slice(last));
  }

  /* ---------- markdown (alle HTML wordt geëscaped; geen ruwe HTML mogelijk) ---------- */
  const FENCE_FLAGS = { safe: 1, change: 1, danger: 1, admin: 1, output: 1 };

  function parseFenceInfo(info) {
    const parts = String(info || '').trim().split(/\s+/).filter(Boolean);
    const o = { lang: '', kind: '', admin: false, output: false };
    parts.forEach(function (p, i) {
      const l = p.toLowerCase();
      if (i === 0 && !FENCE_FLAGS[l]) o.lang = l;
      else if (l === 'admin') o.admin = true;
      else if (l === 'output') o.output = true;
      else if (l === 'safe' || l === 'change' || l === 'danger') o.kind = l;
    });
    if (!o.lang && !o.output) o.lang = 'text';
    return o;
  }

  const KIND_BADGE = { safe: ['b-safe', 'Alleen lezen'], change: ['b-change', 'Wijzigt iets'], danger: ['b-danger', 'Destructief'] };

  function codeBlock(code, info) {
    const o = parseFenceInfo(info);
    let h = '<figure class="codeblock' + (o.output ? ' is-output' : '') + '"><figcaption><span class="lang">' + escapeHtml(o.output ? 'uitvoer' : (o.lang || 'text')) + '</span>';
    if (o.kind) h += '<span class="badge ' + KIND_BADGE[o.kind][0] + '">' + KIND_BADGE[o.kind][1] + '</span>';
    if (o.admin) h += '<span class="badge b-admin">Admin vereist</span>';
    h += '<button type="button" class="copy" data-copy>Kopieer</button></figcaption><pre tabindex="0"><code>' + (o.output ? escapeHtml(code) : highlight(code, o.lang)) + '</code></pre></figure>';
    return h;
  }

  function safeUrl(u) { return /^(https?:\/\/|mailto:|#|\/|\.\/|\.\.\/)/i.test(u) || /^[\w.-]+(\/[\w./#?=&%-]*)?$/.test(u); }

  function inline(s) {
    const codes = [];
    s = s.replace(/`([^`\n]+)`/g, function (m, c) { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    s = escapeHtml(s);
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
    s = s.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, function (m, t, u) {
      if (!safeUrl(u)) return t;
      const ext = /^https?:/i.test(u);
      return '<a href="' + u + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + t + '</a>';
    });
    return s.replace(/\u0000(\d+)\u0000/g, function (m, i) { return '<code>' + escapeHtml(codes[+i]) + '</code>'; });
  }

  const CALLOUTS = { WAARSCHUWING: 'warn', GEVAAR: 'warn', 'LET OP': 'warn', TIP: 'tip', INFO: 'info', VERIFIEER: 'verify' };

  function renderList(items) {
    let html = '';
    const stack = [];
    items.forEach(function (it) {
      while (stack.length && it.indent < stack[stack.length - 1].indent) html += '</li></' + stack.pop().tag + '>';
      const top = stack[stack.length - 1];
      if (!top || it.indent > top.indent) {
        const tag = it.ordered ? 'ol' : 'ul';
        stack.push({ indent: it.indent, tag: tag });
        html += '<' + tag + '><li>' + inline(it.text);
      } else html += '</li><li>' + inline(it.text);
    });
    while (stack.length) html += '</li></' + stack.pop().tag + '>';
    return html;
  }

  function splitRow(l) { return l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); }); }

  function renderMarkdown(src) {
    src = String(src || '').replace(/\u0000/g, '').replace(/\r\n?/g, '\n');
    const lines = src.split('\n');
    const out = [], toc = [], seen = {};
    let i = 0, m;
    while (i < lines.length) {
      const line = lines[i];
      if ((m = /^```\s*(.*)$/.exec(line))) {
        const buf = []; i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) buf.push(lines[i++]);
        i++;
        out.push(codeBlock(buf.join('\n'), m[1]));
        continue;
      }
      if (/^\s*$/.test(line)) { i++; continue; }
      if ((m = /^(#{1,4})\s+(.*?)\s*#*\s*$/.exec(line))) {
        const level = m[1].length, text = m[2];
        let id = slugify(text) || 'sectie';
        if (seen[id]) id += '-' + (++seen[id]); else seen[id] = 1;
        if (level === 2 || level === 3) toc.push({ level: level, text: text.replace(/`/g, ''), id: 'h-' + id });
        out.push('<h' + level + ' id="h-' + id + '">' + inline(text) + '</h' + level + '>');
        i++; continue;
      }
      if (/^\*\*\*+\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
      if (line.indexOf('|') >= 0 && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(lines[i + 1])) {
        const head = splitRow(line); i += 2;
        let t = '<div class="table-wrap"><table><thead><tr>' + head.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
        while (i < lines.length && lines[i].indexOf('|') >= 0 && !/^\s*$/.test(lines[i])) {
          t += '<tr>' + splitRow(lines[i]).map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>'; i++;
        }
        out.push(t + '</tbody></table></div>');
        continue;
      }
      if (/^>\s?/.test(line)) {
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
        let cls = '', label = '';
        const c = /^\[!([A-Z ]+)\]\s*(.*)$/.exec(buf[0]);
        if (c && CALLOUTS[c[1]]) { cls = ' callout-' + CALLOUTS[c[1]]; label = c[1]; buf[0] = c[2]; }
        const text = buf.join(' ').trim();
        out.push('<blockquote class="callout' + cls + '">' + (label ? '<strong class="callout-title">' + escapeHtml(label.charAt(0) + label.slice(1).toLowerCase()) + '</strong> ' : '') + inline(text) + '</blockquote>');
        continue;
      }
      if (/^(\s*)([-*]|\d+\.)\s+/.test(line)) {
        const items = [];
        while (i < lines.length) {
          const lm = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(lines[i]);
          if (lm) { items.push({ indent: lm[1].length, ordered: /\d/.test(lm[2]), text: lm[3] }); i++; }
          else if (/^\s+\S/.test(lines[i]) && items.length) { items[items.length - 1].text += ' ' + lines[i].trim(); i++; }
          else break;
        }
        out.push(renderList(items));
        continue;
      }
      const buf = [line]; i++;
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(```|#{1,4}\s|>|\s*([-*]|\d+\.)\s)/.test(lines[i]) && !(lines[i].indexOf('|') >= 0 && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1]))) buf.push(lines[i++]);
      out.push('<p>' + inline(buf.join(' ')) + '</p>');
    }
    return { html: out.join('\n'), toc: toc };
  }

  function extractCommands(content) {
    const res = [], rx = /^```[ \t]*(.*)\n([\s\S]*?)^```[ \t]*$/gm;
    let m;
    String(content || '').replace(/\r\n?/g, '\n');
    const text = String(content || '').replace(/\r\n?/g, '\n');
    while ((m = rx.exec(text))) {
      const o = parseFenceInfo(m[1]);
      if (o.output) continue;
      const code = m[2].replace(/\n$/, '');
      if (code.trim()) res.push({ lang: o.lang, kind: o.kind, admin: o.admin, code: code });
    }
    return res;
  }

  /* ---------- artikelen: parser, validatie, export ---------- */
  function splitList(v) {
    if (Array.isArray(v)) return v.map(function (x) { return String(x).trim(); }).filter(Boolean);
    v = String(v == null ? '' : v).trim();
    if (v[0] === '[' && v[v.length - 1] === ']') v = v.slice(1, -1);
    return v.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function parseSourceLine(v) {
    const p = String(v).split('|').map(function (x) { return x.trim(); });
    return { title: p[0] || '', url: p[1] || '', type: (p[2] || 'general').toLowerCase(), accessed: p[3] || '' };
  }

  const META_MAP = { wp: 'workProcesses', related: 'relatedArticles', errorcodes: 'errorCodes', status: 'verification', created: 'createdAt', updated: 'updatedAt' };
  const LIST_KEYS = { tags: 1, labs: 1, tech: 1, workProcesses: 1, relatedArticles: 1, errorCodes: 1 };

  function parseMeta(fmLines) {
    const o = { sources: [] };
    fmLines.forEach(function (l) {
      const m = /^([A-Za-z]+):\s*(.*)$/.exec(l);
      if (!m) return;
      const raw = m[1].toLowerCase();
      if (raw === 'source') { o.sources.push(parseSourceLine(m[2])); return; }
      let k = META_MAP[raw] || Object.keys({ id: 1, title: 1, slug: 1, category: 1, subcategory: 1, description: 1, platform: 1, version: 1, difficulty: 1, tech: 1, tags: 1, labs: 1, rights: 1, kind: 1 }).find(function (x) { return x === raw; });
      if (!k) { o['_unknown_' + raw] = m[2]; return; }
      o[k] = LIST_KEYS[k] ? splitList(m[2]) : m[2].trim();
    });
    return o;
  }

  /** Bundel met één of meer artikelen: frontmatter tussen '---' regels, daarna Markdown. */
  function parseBundle(text, fileName) {
    text = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const lines = text.split('\n'), items = [], errors = [];
    let i = 0;
    while (i < lines.length) {
      if (lines[i].trim() === '') { i++; continue; }
      if (lines[i] !== '---') {
        errors.push((fileName || 'tekst') + ':' + (i + 1) + ': verwacht een regel met alleen "---"');
        while (i < lines.length && lines[i] !== '---') i++;
        continue;
      }
      const startLine = i + 1;
      i++;
      const fm = [];
      while (i < lines.length && lines[i] !== '---') fm.push(lines[i++]);
      if (i >= lines.length) { errors.push((fileName || 'tekst') + ':' + startLine + ': frontmatter niet afgesloten'); break; }
      i++;
      const body = [];
      while (i < lines.length && lines[i] !== '---') body.push(lines[i++]);
      const meta = parseMeta(fm);
      meta.content = body.join('\n').trim();
      items.push(meta);
    }
    return { items: items, errors: errors };
  }

  function osFamilies(a) {
    const t = fold((a.platform || '') + ' ' + (a.tech || []).join(' '));
    const r = [];
    if (/windows|powershell|hyper-v/.test(t)) r.push('Windows');
    if (/linux|ubuntu|debian|rhel|rocky|fedora|proxmox|kvm|bash/.test(t)) r.push('Linux');
    if (/cisco|\bios\b/.test(t)) r.push('Cisco');
    if (/vmware|esxi|vsphere/.test(t)) r.push('VMware');
    if (/sql|mysql|maria|postgres|sqlite|redis|mongo/.test(t)) r.push('Databases');
    if (!r.length) r.push('Platformonafhankelijk');
    return r;
  }

  function buildArticle(input, ctx) {
    ctx = ctx || {};
    const errors = [], warnings = [];
    if (!input || typeof input !== 'object' || Array.isArray(input)) return { article: null, errors: ['Artikel is geen object'], warnings: warnings };
    Object.keys(input).forEach(function (k) {
      if (k.indexOf('_unknown_') === 0) warnings.push('Onbekend veld genegeerd: ' + k.slice(9));
      else if (KNOWN_KEYS.indexOf(k) < 0 && k !== 'content') warnings.push('Onbekend veld genegeerd: ' + k);
    });
    const a = {};
    a.title = clean(input.title, 200);
    if (!a.title) errors.push('title ontbreekt');
    let cat = fold(clean(input.category, 60));
    const byLetter = CATEGORIES.find(function (c) { return c.letter.toLowerCase() === cat; });
    if (byLetter) cat = byLetter.id;
    if (!CATEGORIES.some(function (c) { return c.id === cat; })) errors.push('category onbekend: "' + clean(input.category, 60) + '" (kies uit ' + CATEGORIES.map(function (c) { return c.id; }).join(', ') + ')');
    a.category = cat;
    a.subcategory = clean(input.subcategory, 100) || 'Algemeen';
    a.description = clean(input.description, 500);
    if (!a.description) errors.push('description ontbreekt');
    a.content = String(input.content == null ? '' : input.content).replace(/\u0000/g, '').replace(/\r\n?/g, '\n').trim();
    if (!a.content) errors.push('content ontbreekt');
    if (a.content.length > LIMITS.content) errors.push('content te lang (max ' + LIMITS.content + ' tekens)');
    if (/<\s*script|javascript:|\son\w+\s*=/i.test(a.content)) warnings.push('Content bevat HTML/script-achtige tekst; deze wordt als platte tekst getoond en nooit uitgevoerd.');
    a.platform = clean(input.platform, 200) || 'Platformonafhankelijk';
    a.version = clean(input.version, 200);
    const diff = fold(clean(input.difficulty, 30)) || 'gemiddeld';
    if (DIFFICULTIES.indexOf(diff) < 0) errors.push('difficulty moet zijn: ' + DIFFICULTIES.join(', '));
    a.difficulty = diff;
    a.tech = splitList(input.tech).map(function (x) { return clean(x, 40); }).slice(0, 10);
    a.tags = splitList(input.tags).map(function (x) { return clean(x, 40); }).filter(Boolean).slice(0, 40);
    a.labs = splitList(input.labs).map(function (x) { return clean(x, 80); }).filter(Boolean).slice(0, 12);
    a.relatedArticles = splitList(input.relatedArticles).map(function (x) { return slugify(x); }).filter(Boolean).slice(0, 30);
    a.workProcesses = splitList(input.workProcesses).map(function (x) { return clean(x, 20).toUpperCase(); });
    a.workProcesses.forEach(function (w) { if (!WORKPROCESSES.some(function (p) { return p.code === w; })) errors.push('Onbekend werkproces: ' + w); });
    a.rights = clean(input.rights, 300);
    const ver = fold(clean(input.verification, 20)) || 'practice';
    if (!VERIFICATION[ver]) errors.push('verification moet zijn: ' + Object.keys(VERIFICATION).join(', '));
    a.verification = ver;
    const kind = fold(clean(input.kind, 30)) || 'reference';
    if (KINDS.indexOf(kind) < 0) errors.push('kind moet zijn: ' + KINDS.join(', '));
    a.kind = kind;
    a.errorCodes = splitList(input.errorCodes).map(function (x) { return clean(x, 40); }).slice(0, 30);
    a.sources = [];
    (Array.isArray(input.sources) ? input.sources : []).slice(0, 30).forEach(function (s, n) {
      if (!s || typeof s !== 'object') { errors.push('bron ' + (n + 1) + ' is geen object'); return; }
      const src = { title: clean(s.title, 200), url: clean(s.url, 500), type: fold(clean(s.type, 20)) || 'general', accessed: clean(s.accessed, 60) };
      if (!src.title) errors.push('bron ' + (n + 1) + ': titel ontbreekt');
      if (!/^https?:\/\/[^\s<>"']+$/i.test(src.url)) errors.push('bron ' + (n + 1) + ': url moet met http:// of https:// beginnen');
      if (!VERIFICATION[src.type]) errors.push('bron ' + (n + 1) + ': type moet zijn: ' + Object.keys(VERIFICATION).join(', '));
      a.sources.push(src);
    });
    const slug = clean(input.slug || input.id, 100) || slugify(a.title);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errors.push('slug ongeldig (alleen a-z, 0-9 en -): "' + slug + '"');
    a.slug = slug; a.id = slug;
    const cmds = extractCommands(a.content);
    const seen = {};
    cmds.forEach(function (c) { seen[c.code] = 1; });
    (Array.isArray(input.commands) ? input.commands : []).slice(0, 200).forEach(function (c) {
      const code = clean(typeof c === 'string' ? c : (c && c.code), 4000);
      if (code && !seen[code]) { seen[code] = 1; cmds.push({ lang: clean(c && c.lang, 20) || 'text', kind: '', admin: false, code: code }); }
    });
    a.commands = cmds;
    const d = /^\d{4}-\d{2}-\d{2}/;
    const today = ctx.today || new Date().toISOString().slice(0, 10);
    a.createdAt = d.test(String(input.createdAt || '')) ? String(input.createdAt).slice(0, 25) : today;
    a.updatedAt = d.test(String(input.updatedAt || '')) ? String(input.updatedAt).slice(0, 25) : a.createdAt;
    return { article: errors.length ? null : a, errors: errors, warnings: warnings };
  }

  /** Controles over de hele set (build: fouten; import: waarschuwingen). */
  function checkSet(articles) {
    const issues = [], slugs = {};
    articles.forEach(function (a) {
      if (slugs[a.slug]) issues.push('Dubbele slug: ' + a.slug);
      slugs[a.slug] = 1;
    });
    articles.forEach(function (a) {
      a.relatedArticles.forEach(function (r) { if (!slugs[r]) issues.push(a.slug + ': gerelateerd artikel bestaat niet: ' + r); });
    });
    return issues;
  }

  function parseImportText(text, fileName) {
    const res = { articles: [], errors: [], warnings: [] };
    text = String(text || '');
    if (text.length > LIMITS.file) { res.errors.push({ label: fileName || 'bestand', messages: ['Bestand te groot (max 10 MB)'] }); return res; }
    let items = [];
    const isMd = /\.(md|markdown)$/i.test(fileName || '') || /^\s*---\r?\n/.test(text);
    if (isMd) {
      const p = parseBundle(text, fileName);
      p.errors.forEach(function (e) { res.errors.push({ label: fileName || 'tekst', messages: [e] }); });
      items = p.items;
    } else {
      let j;
      try { j = JSON.parse(text); } catch (e) { res.errors.push({ label: fileName || 'JSON', messages: ['Ongeldige JSON: ' + e.message] }); return res; }
      if (j && !Array.isArray(j) && j.schema && j.schema !== SCHEMA) res.warnings.push('Schema "' + j.schema + '" wijkt af van "' + SCHEMA + '"; import wordt toch geprobeerd.');
      items = Array.isArray(j) ? j : (j && Array.isArray(j.articles) ? j.articles : null);
      if (!items) { res.errors.push({ label: fileName || 'JSON', messages: ['Verwacht een array of {"articles": [...]}'] }); return res; }
    }
    if (items.length > LIMITS.articles) { res.errors.push({ label: fileName || 'bestand', messages: ['Te veel artikelen (max ' + LIMITS.articles + ')'] }); return res; }
    items.forEach(function (it, n) {
      const b = buildArticle(it);
      const label = '#' + (n + 1) + ' ' + clean(it && it.title, 80);
      if (b.errors.length) res.errors.push({ label: label, messages: b.errors });
      else res.articles.push(b.article);
      b.warnings.forEach(function (w) { res.warnings.push(label + ': ' + w); });
    });
    const seen = {};
    res.articles = res.articles.filter(function (a) {
      if (seen[a.slug]) { res.errors.push({ label: a.title, messages: ['Dubbele slug in importbestand: ' + a.slug] }); return false; }
      seen[a.slug] = 1; return true;
    });
    return res;
  }

  /* ---------- commandolijst (content/commands.txt) ---------- */
  const COMMAND_TOPICS = [
    { id: 'cisco', title: 'Cisco IOS', lang: 'cisco' },
    { id: 'windows', title: 'Windows (CMD)', lang: 'cmd' },
    { id: 'powershell', title: 'PowerShell en Windows Server', lang: 'powershell' },
    { id: 'linux', title: 'Linux', lang: 'bash' },
    { id: 'tools', title: 'Netwerk- en securitytools', lang: 'bash' }
  ];
  function parseCommands(text) {
    const items = [], errors = [];
    const topics = {};
    COMMAND_TOPICS.forEach(function (t) { topics[t.id] = 1; });
    let topic = '', group = '', about = '', cur = null, lineNo = 0;
    function flush() {
      if (!cur) return;
      if (!cur.cmd.length) errors.push('regel ' + cur.line + ': uitleg of modus zonder commando');
      else if (!cur.desc) errors.push('regel ' + cur.line + ': commando zonder uitleg (> ...)');
      else if (!topic) errors.push('regel ' + cur.line + ': geen @topic');
      else items.push({ topic: topic, group: group, about: about, cmd: cur.cmd.join('\n'), mode: cur.mode, desc: cur.desc, warn: cur.warn });
      cur = null;
    }
    String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach(function (raw) {
      lineNo++;
      if (/^#/.test(raw)) return;
      if (!raw.trim()) { flush(); return; }
      const m = /^([@$~>!]) ?(.*)$/.exec(raw);
      if (!m) { errors.push('regel ' + lineNo + ': onbekend begin: ' + raw.slice(0, 40)); return; }
      const k = m[1], v = m[2];
      if (k === '@') {
        flush();
        const d = /^(topic|group|about) (.+)$/.exec(v.trim());
        if (!d) { errors.push('regel ' + lineNo + ': gebruik @topic, @group of @about'); return; }
        if (d[1] === 'topic') {
          if (!topics[d[2]]) errors.push('regel ' + lineNo + ': onbekend onderwerp ' + d[2]);
          topic = d[2]; group = ''; about = '';
        } else if (d[1] === 'group') { group = d[2].slice(0, 120); about = ''; }
        else about = d[2].slice(0, 800);
        return;
      }
      if (!cur) cur = { cmd: [], mode: '', desc: '', warn: '', line: lineNo };
      if (k === '$') {
        if (cur.desc) { flush(); cur = { cmd: [], mode: '', desc: '', warn: '', line: lineNo }; }
        if (v.length > 400) errors.push('regel ' + lineNo + ': commando te lang');
        cur.cmd.push(v.replace(/\s+$/, ''));
      } else if (k === '~') cur.mode = v.trim().slice(0, 40);
      else if (k === '>') cur.desc = (cur.desc ? cur.desc + ' ' : '') + v.trim().slice(0, 600);
      else if (k === '!') cur.warn = (cur.warn ? cur.warn + ' ' : '') + v.trim().slice(0, 400);
    });
    flush();
    // Vaste, leesbare adressen: onderwerp + eerste regel van het commando.
    const seen = {};
    items.forEach(function (c) {
      const base = c.topic + '-' + (slugify(c.cmd.split('\n')[0]) || 'commando');
      let id = base, n = 2;
      while (seen[id]) id = base + '-' + n++;
      seen[id] = 1;
      c.id = id;
    });
    return { items: items, errors: errors };
  }

  function toExport(a) {
    const o = {};
    ['id', 'title', 'slug', 'category', 'subcategory', 'description', 'content', 'commands', 'platform', 'version', 'difficulty', 'kind', 'tech', 'tags', 'labs', 'relatedArticles', 'workProcesses', 'rights', 'verification', 'errorCodes', 'sources', 'createdAt', 'updatedAt'].forEach(function (k) { o[k] = a[k]; });
    return o;
  }
  function exportJson(articles) {
    return JSON.stringify({ schema: SCHEMA, exportedAt: new Date().toISOString(), articles: articles.map(toExport) }, null, 2);
  }
  function exportMarkdown(a) {
    const l = ['---', 'id: ' + a.slug, 'title: ' + a.title, 'category: ' + a.category, 'subcategory: ' + a.subcategory, 'description: ' + a.description,
      'kind: ' + a.kind, 'platform: ' + a.platform, 'version: ' + a.version, 'difficulty: ' + a.difficulty, 'tech: [' + a.tech.join(', ') + ']',
      'tags: [' + a.tags.join(', ') + ']', 'wp: [' + a.workProcesses.join(', ') + ']', 'related: [' + a.relatedArticles.join(', ') + ']',
      'rights: ' + a.rights, 'status: ' + a.verification, 'errorcodes: [' + a.errorCodes.join(', ') + ']', 'created: ' + a.createdAt, 'updated: ' + a.updatedAt];
    a.sources.forEach(function (s) { l.push('source: ' + [s.title, s.url, s.type, s.accessed].join(' | ').replace(/ \| $/, '')); });
    l.push('---', a.content, '');
    return l.join('\n');
  }

  /* ---------- zoeken ---------- */
  const STOP = new Set('de het een en of van voor met te in op is ik mijn hoe wat kan niet werkt werken wil moet naar aan bij om dat die er geen the a an to how do does i my not working doesnt dont what is are of for with on and or can'.split(' '));
  const SYN = {
    wachtwoord: ['password', 'laps'], password: ['wachtwoord', 'laps'], gebruiker: ['user', 'account'], gebruikers: ['users', 'accounts'], user: ['gebruiker'],
    map: ['folder', 'directory'], bestand: ['file'], bestanden: ['files'], internet: ['netwerk', 'network'], netwerk: ['network'],
    toevoegen: ['add', 'new'], verwijderen: ['remove', 'delete', 'del', 'rm'], herstellen: ['restore', 'repair', 'recovery'], terugzetten: ['restore', 'recovery'],
    schijf: ['disk', 'drive', 'storage', 'opslag'], geheugen: ['memory', 'ram', 'swap'], printer: ['spooler', 'print'], afdrukken: ['print'], inloggen: ['login', 'aanmelden', 'logon'],
    aanmelden: ['login', 'logon'], rechten: ['permissions', 'acl', 'ntfs'], toegang: ['access'], firewall: ['ufw', 'netsh', 'nftables', 'iptables', 'opnsense'], 'back-up': ['backup'], backup: ['back-up'],
    traag: ['slow', 'performance', 'prestaties'], vastgelopen: ['hang', 'frozen'], opstarten: ['start', 'boot', 'bcdedit'], herstarten: ['restart', 'reboot'],
    versleuteling: ['encryptie', 'bitlocker', 'encryption', 'tls'], encryptie: ['versleuteling', 'bitlocker', 'tls'], certificaat: ['certificate', 'tls', 'ssl', 'pki', 'adcs'],
    mail: ['email', 'outlook', 'exchange', 'smtp', 'spf', 'dmarc'], email: ['mail', 'outlook', 'exchange'], koppelen: ['mount', 'share', 'net'],
    uitrollen: ['deploy', 'install', 'installeren'], beveiliging: ['security', 'hardening'], wijziging: ['change', 'rfc'], storing: ['incident', 'fout', 'probleem'],
    logboek: ['log', 'logs', 'event', 'journalctl'], opslag: ['storage', 'disk', 'schijf', 'san', 'nas', 'raid'], container: ['docker', 'pod', 'kubernetes'],
    privacy: ['avg', 'gdpr'], beschikbaarheid: ['sla', 'ha', 'redundantie'], taak: ['cron', 'schtasks', 'timer'],
    ticket: ['melding', 'call', 'topdesk', 'incident'], melding: ['ticket', 'call', 'topdesk', 'incident'], call: ['melding', 'ticket', 'topdesk']
  };

  function parseQuery(q) {
    const folded = fold(q).trim();
    let toks = folded.split(/\s+/).filter(Boolean).map(function (t) { return t.replace(/^[("'\[]+|[)"'\],;:!?]+$/g, ''); }).filter(Boolean);
    const sig = toks.filter(function (t) { return !STOP.has(t); });
    return { folded: folded, tokens: sig.length ? sig : toks, trouble: /werkt (niet|nog niet)|not working|doesn'?t work|kapot|storing|probleem|fout|error|lukt niet/.test(folded) };
  }

  function buildIndex(articles) {
    return articles.map(function (a) {
      const cmd = fold((a.commands || []).map(function (c) { return typeof c === 'string' ? c : c.code; }).join('\n'));
      const title = fold(a.title);
      return {
        a: a,
        f: {
          title: title, titleWords: title.split(/[^a-z0-9]+/).filter(Boolean),
          cmd: cmd, cmdTokens: new Set(cmd.split(/[\s|;(){}=,"']+/).filter(Boolean)),
          tags: (a.tags || []).map(fold), tech: fold((a.tech || []).join(' ')),
          errs: (a.errorCodes || []).map(fold).join(' '), desc: fold(a.description),
          sub: fold(a.subcategory), cat: fold((CATEGORIES.find(function (c) { return c.id === a.category; }) || {}).title || ''),
          body: fold(a.content), plat: fold(a.platform), os: osFamilies(a)
        }
      };
    });
  }

  function scoreToken(f, t) {
    let s = 0;
    if (f.titleWords.indexOf(t) >= 0) s += 40; else if (f.titleWords.some(function (w) { return w.indexOf(t) === 0; })) s += 30; else if (f.title.indexOf(t) >= 0) s += 20;
    if (f.cmdTokens.has(t)) s += 36; else if (f.cmd.indexOf(t) >= 0) s += 26;
    if (f.tags.indexOf(t) >= 0) s += 32; else if (f.tags.some(function (x) { return x.indexOf(t) >= 0; })) s += 22;
    if (f.errs.indexOf(t) >= 0) s += 30;
    if (f.desc.indexOf(t) >= 0) s += 12;
    if (f.sub.indexOf(t) >= 0 || f.cat.indexOf(t) >= 0) s += 8;
    if (f.tech.indexOf(t) >= 0 || f.plat.indexOf(t) >= 0) s += 10;
    if (f.body.indexOf(t) >= 0) s += 3;
    return s;
  }

  function matchesFilters(it, flt) {
    if (!flt) return true;
    if (flt.os && it.f.os.indexOf(flt.os) < 0) return false;
    if (flt.category && it.a.category !== flt.category) return false;
    if (flt.difficulty && it.a.difficulty !== flt.difficulty) return false;
    if (flt.tech && (it.a.tech || []).map(fold).indexOf(fold(flt.tech)) < 0) return false;
    if (flt.kind && it.a.kind !== flt.kind) return false;
    return true;
  }

  function search(index, query, filters, opts) {
    opts = opts || {};
    const pool = index.filter(function (it) { return matchesFilters(it, filters); });
    const q = parseQuery(query);
    if (!q.folded) {
      return pool.map(function (it) { return { article: it.a, score: 0 }; }).sort(function (x, y) { return x.article.title.localeCompare(y.article.title, 'nl'); });
    }
    const groups = q.tokens.map(function (t) {
      const g = [t], alt = t.replace(/^[-/]+/, '');
      if (alt && alt !== t) g.push(alt);
      (SYN[t] || []).forEach(function (s) { g.push(s); });
      return g;
    });
    function tokScore(f, g) {
      let best = 0;
      g.forEach(function (t, i) { const s = scoreToken(f, t) * (i === 0 ? 1 : 0.85); if (s > best) best = s; });
      return best;
    }
    function run(minRatio) {
      const res = [];
      pool.forEach(function (it) {
        let total = 0, hit = 0;
        groups.forEach(function (g) { const s = tokScore(it.f, g); if (s > 0) { hit++; total += s; } });
        if (!hit || hit / groups.length < minRatio) return;
        if (q.folded.length >= 3) {
          if (it.f.cmd.indexOf(q.folded) >= 0) total += 100;
          if (it.f.title.indexOf(q.folded) >= 0) total += 80;
          else if (it.f.desc.indexOf(q.folded) >= 0) total += 20;
        }
        if (q.trouble && it.a.kind === 'troubleshooting') total += 25;
        if (hit < groups.length) total *= 0.5;
        res.push({ article: it.a, score: total });
      });
      return res;
    }
    let res = run(1);
    if (!res.length && groups.length > 1) res = run(0.5);
    res.sort(function (x, y) { return y.score - x.score || x.article.title.localeCompare(y.article.title, 'nl'); });
    return opts.limit ? res.slice(0, opts.limit) : res;
  }

  function snippet(article, query, len) {
    len = len || 160;
    const toks = parseQuery(query).tokens;
    const text = String(article.content || '').replace(/```[^\n]*\n/g, '').replace(/[#*`>|]/g, ' ').replace(/\s+/g, ' ');
    const ft = fold(text);
    if (ft.length === text.length) {
      for (let k = 0; k < toks.length; k++) {
        const p = ft.indexOf(toks[k]);
        if (p >= 0) { const s = Math.max(0, p - 50); return (s ? '…' : '') + text.slice(s, s + len).trim() + '…'; }
      }
    }
    return article.description;
  }

  function markTerms(text, query) {
    const toks = parseQuery(query).tokens.filter(function (t) { return t.length > 1; });
    const ft = fold(text);
    if (ft.length !== String(text).length || !toks.length) return escapeHtml(text);
    const mark = new Array(text.length).fill(false);
    toks.forEach(function (t) { let p = ft.indexOf(t); while (p >= 0) { for (let k = p; k < p + t.length; k++) mark[k] = true; p = ft.indexOf(t, p + t.length); } });
    let out = '', open = false;
    for (let k = 0; k < text.length; k++) {
      if (mark[k] && !open) { out += '<mark>'; open = true; }
      if (!mark[k] && open) { out += '</mark>'; open = false; }
      out += escapeHtml(text[k]);
    }
    return out + (open ? '</mark>' : '');
  }

  function parseRoute(hash) {
    const h = String(hash || '').replace(/^#/, '') || '/';
    const qi = h.indexOf('?'), path = qi < 0 ? h : h.slice(0, qi), params = {};
    if (qi >= 0) new URLSearchParams(h.slice(qi + 1)).forEach(function (v, k) { params[k] = v; });
    const p = path.split('/').filter(Boolean).map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    if (!p.length) return { name: 'home', params: params };
    switch (p[0]) {
      case 'c': return { name: 'category', id: p[1], params: params };
      case 'a': return { name: 'article', slug: p[1], params: params };
      case 'q': return { name: 'quiz', slug: p[1], params: params };
      case 'search': return { name: 'search', params: params };
      case 'vergelijk': return { name: 'compare', a: p[1], b: p[2], params: params };
      case 'woordenlijst': return { name: 'glossary', params: params };
      case 'leerpaden': return { name: 'paths', params: params };
      case 'wp': return { name: 'wp', code: p[1], params: params };
      case 'new': return { name: 'new', params: params };
      case 'edit': return { name: 'edit', slug: p[1], params: params };
      case 'beheer': return { name: 'manage', params: params };
      case 'commandos': return p[1] ? { name: 'command', id: p[1], params: params } : { name: 'commands', params: params };
      default: return { name: 'notfound', params: params };
    }
  }

  return {
    SCHEMA: SCHEMA, CATEGORIES: CATEGORIES, WORKPROCESSES: WORKPROCESSES, DIFFICULTIES: DIFFICULTIES, VERIFICATION: VERIFICATION, KINDS: KINDS, KIND_LABELS: KIND_LABELS, LIMITS: LIMITS,
    COMMAND_TOPICS: COMMAND_TOPICS, parseCommands: parseCommands,
    fold: fold, slugify: slugify, escapeHtml: escapeHtml, highlight: highlight, renderMarkdown: renderMarkdown, extractCommands: extractCommands,
    parseBundle: parseBundle, buildArticle: buildArticle, checkSet: checkSet, parseImportText: parseImportText,
    exportJson: exportJson, exportMarkdown: exportMarkdown, toExport: toExport, osFamilies: osFamilies,
    buildIndex: buildIndex, search: search, parseQuery: parseQuery, snippet: snippet, markTerms: markTerms, parseRoute: parseRoute
  };
});
