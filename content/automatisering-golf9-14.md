---
id: auto-ansible-linux-patching-reboot-veilig
title: Linux-servers veilig patchen en conditioneel herstarten met Ansible
category: automatisering
subcategory: Ansible
description: Ubuntu-, Debian- en RHEL-servers geautomatiseerd patchen en uitsluitend gecontroleerd herstarten wanneer kernel- of systeembibliotheken dat vereisen.
kind: procedure
platform: Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, Linux, Ubuntu, RHEL]
tags: [Ansible, patching, apt, dnf, reboot, needs-restarting, reboot-required, Linux, onderhoud, serial]
wp: [P2-K1-W2, B1-K2-W2]
related: [ansible-rolling-deployment-serial, ansible-check-diff-wijzigingen-valideren, auto-ansible-windows-updates-win-updates, auto-ansible-monitoring-node-exporter-uitrol]
status: practice
errorcodes: []
source: Ansible Builtin Collection Documentation | https://docs.ansible.com/ansible/latest/collections/ansible/builtin/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het handmatig bijwerken van tientallen Linux-servers kost veel tijd en leidt snel tot achterstallige beveiligingsupdates of ongeplande herstarts. Met één Ansible-playbook werk je zowel Debian/Ubuntu- als RHEL-gebaseerde hosts veilig en in kleine groepen (`serial`) bij, terwijl `ansible.builtin.reboot` alleen wordt uitgevoerd wanneer het besturingssysteem daadwerkelijk om een herstart vraagt.

## Kernonderdelen en opties

Voor een voorspelbaar patchvenster combineer je pakketbeheermodules met besturingssysteem-specifieke herstartdetectie. Op Debian en Ubuntu maakt het systeem bij kernel- of `libc`-updates het bestand `/var/run/reboot-required` aan. Op RHEL, Rocky Linux en AlmaLinux controleer je met `dnf needs-restarting -r` (uit het pakket `dnf-utils`) of een herstart nodig is; exitcode `1` betekent dat een herstart vereist is.

| Onderdeel | Doel | Belangrijke optie / gedrag |
| --- | --- | --- |
| `serial: "25%"` | Beperkt gelijktijdige updates tot een kwart van de groep | Voorkomt dat een heel cluster tegelijk offline gaat |
| `ansible.builtin.apt` | Werkt pakketten bij op Debian/Ubuntu | `upgrade: dist` en `update_cache: true` |
| `ansible.builtin.dnf` | Werkt pakketten bij op RHEL/Rocky/Alma | `name: "*"` en `state: latest` |
| `ansible.builtin.stat` | Controleert of `/var/run/reboot-required` bestaat | Zet `stat.exists` voor voorwaardelijke reboot |
| `dnf needs-restarting -r` | Detecteert vereiste reboot op RHEL-familie | Exitcode `0` = geen reboot, exitcode `1` = reboot nodig |
| `ansible.builtin.reboot` | Herstart de host en wacht tot SSH weer bereikbaar is | `reboot_timeout: 600` voorkomt vroegtijdige time-outs |

## Stappenplan en voorbeeldscript

Sla onderstaand playbook op als `patch-linux.yml`. Het playbook verwerkt servers in batches van twee, werkt de pakketten bij op basis van `ansible_facts['os_family']` en voert uitsluitend een herstart uit wanneer de detectie positief is.

```yaml
- name: Linux-servers veilig patchen en conditioneel herstarten
  hosts: linux_servers
  become: true
  serial: 2
  max_fail_percentage: 20

  tasks:
    - name: Pakketcache bijwerken en updates installeren (Debian/Ubuntu)
      ansible.builtin.apt:
        update_cache: true
        cache_valid_time: 3600
        upgrade: dist
        autoremove: true
      when: ansible_facts['os_family'] == 'Debian'

    - name: Controleren of herstart vereist is (Debian/Ubuntu)
      ansible.builtin.stat:
        path: /var/run/reboot-required
      register: debian_reboot_flag
      when: ansible_facts['os_family'] == 'Debian'

    - name: Alle pakketten bijwerken (RHEL/Rocky/Alma)
      ansible.builtin.dnf:
        name: "*"
        state: latest
        update_cache: true
      when: ansible_facts['os_family'] == 'RedHat'

    - name: Controleren of dnf-utils aanwezig is (RHEL-familie)
      ansible.builtin.dnf:
        name: dnf-utils
        state: present
      when: ansible_facts['os_family'] == 'RedHat'

    - name: Controleren of herstart vereist is (RHEL-familie)
      ansible.builtin.command:
        cmd: dnf needs-restarting -r
      register: rhel_reboot_check
      changed_when: false
      failed_when: rhel_reboot_check.rc not in [0, 1]
      when: ansible_facts['os_family'] == 'RedHat'

    - name: Host gecontroleerd herstarten indien vereist
      ansible.builtin.reboot:
        msg: "Gecontroleerde herstart na Ansible patchronde"
        pre_reboot_delay: 5
        post_reboot_delay: 15
        reboot_timeout: 600
      when: >
        (debian_reboot_flag.stat.exists | default(false)) or
        (rhel_reboot_check.rc | default(0) == 1)
```

Voer het playbook eerst uit in check-modus en start daarna de echte patchronde:

```bash safe
ansible-playbook -i inventory.ini patch-linux.yml --check --diff
```

```bash change
ansible-playbook -i inventory.ini patch-linux.yml
```

## Voorbeeld

```text output
PLAY [Linux-servers veilig patchen en conditioneel herstarten] ****************

TASK [Pakketcache bijwerken en updates installeren (Debian/Ubuntu)] ***********
changed: [web01.intern]
ok: [web02.intern]

TASK [Controleren of herstart vereist is (Debian/Ubuntu)] *********************
ok: [web01.intern]
ok: [web02.intern]

TASK [Host gecontroleerd herstarten indien vereist] ***************************
changed: [web01.intern]
skipping: [web02.intern]

PLAY RECAP ********************************************************************
web01.intern : ok=4  changed=2  unreachable=0  failed=0  skipped=3
web02.intern : ok=3  changed=0  unreachable=0  failed=0  skipped=4
```

## Veelvoorkomende fouten

- **Onverwachte falende taak bij `dnf needs-restarting -r`**: Zonder `failed_when: rhel_reboot_check.rc not in [0, 1]` breekt Ansible de play af zodra een herstart nodig is, omdat exitcode `1` standaard als fout geldt.
- **Interactieve dpkg-prompts op Ubuntu/Debian**: Wanneer een configuratiebestand handmatig is aangepast, kan `apt` blijven hangen. Voeg `environment: { DEBIAN_FRONTEND: noninteractive }` toe aan de `apt`-taak om prompts te voorkomen.
- **Alle nodes tegelijk herstarten**: Zonder `serial` herstarten alle hosts in de groep tegelijk, waardoor loadbalancers of clusters volledig onbereikbaar raken.
- **Time-out bij trage fysieke servers**: Fysieke servers met uitgebreide BIOS/POST-controles doen soms langer dan 300 seconden over een herstart. Verhoog `reboot_timeout` naar minimaal `600` seconden.

## Controle achteraf

Verifieer na afloop van het patchvenster de uptime, de draaiende kernelversie en of alle kritieke systemd-services actief zijn:

```bash safe
ansible linux_servers -i inventory.ini -m ansible.builtin.shell -a "uname -r; uptime -p; systemctl --failed --no-legend"
```

---
id: auto-ansible-windows-updates-win-updates
title: Windows Servers in waves patchen met ansible.windows.win_updates
category: automatisering
subcategory: Ansible
description: Windows Servers gestructureerd in patch-waves bijwerken, loggen en gecontroleerd herstarten via ansible.windows.win_updates.
kind: procedure
platform: Windows Server / Ansible
difficulty: gemiddeld
tech: [Ansible, Windows Server, WinRM, PowerShell]
tags: [Ansible, win_updates, Windows Update, patching, waves, serial, WinRM, reboot, onderhoud, wsus]
wp: [P2-K1-W2, B1-K2-W2]
related: [ansible-windows-winrm-beheren, ansible-rolling-deployment-serial, auto-ansible-linux-patching-reboot-veilig, ansible-check-diff-wijzigingen-valideren]
status: practice
errorcodes: []
source: Ansible Windows Collection Documentation | https://docs.ansible.com/ansible/latest/collections/ansible/windows/win_updates_module.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het patchen van Windows Servers met handmatige RDP-sessies is foutgevoelig en schaalt niet in grotere omgevingen. Met de module `ansible.windows.win_updates` installeer je beveiligings- en kritieke updates in beheerste waves, met automatische afhandeling van meerdere opeenvolgende herstarts en een duidelijke rapportage per server.

## Kernonderdelen en opties

De module `ansible.windows.win_updates` stuurt de Windows Update Agent (WUA) aan op doelservers en ondersteunt zowel directe Microsoft Update-bronnen als een interne WSUS-server. Voor een veilige uitrol verdeel je servers in inventory-groepen (`wave1_test`, `wave2_prod`) en beperk je gelijktijdigheid met `serial`.

| Parameter / Onderdeel | Functie | Aanbevolen waarde |
| --- | --- | --- |
| `category_names` | Filtert welke updatecategorieën worden geïnstalleerd | `['SecurityUpdates', 'CriticalUpdates', 'UpdateRollups']` |
| `state` | Bepaalt of updates worden gezocht, gedownload of geïnstalleerd | `searched` (audit) of `installed` (uitvoeren) |
| `reboot` | Herstart de server automatisch wanneer updates dat vereisen | `true` (voert ook vervolgronden uit na reboot) |
| `reboot_timeout` | Maximale wachttijd in seconden na herstart | `1200` (Windows-updates kunnen lang duren bij opstarten) |
| `reject_list` | Sluit specifieke KB-nummers of titels uit | Bijv. `['KB5034441']` bij bekende regressies |
| `log_path` | Schrijft een gedetailleerd logbestand op de Windows-host | `C:\Windows\Temp\ansible_win_updates.log` |

## Stappenplan en voorbeeldscript

Installeer eerst de officiële `ansible.windows`-collectie op de Ansible control node:

```bash safe
ansible-galaxy collection install ansible.windows
```

Gebruik onderstaand playbook `patch-windows-waves.yml` om eerst updates te inventariseren of direct in waves van twee servers te installeren. De doelgroep geef je mee via `-e target_wave=wave1_test`.

```yaml
- name: Windows Servers patchen in waves
  hosts: "{{ target_wave | default('wave1_test') }}"
  gather_facts: false
  serial: 2
  max_fail_percentage: 25

  vars:
    update_categories:
      - SecurityUpdates
      - CriticalUpdates
      - UpdateRollups
    excluded_kbs: []

  tasks:
    - name: WinRM-bereikbaarheid controleren vóór patchronde
      ansible.windows.win_ping:

    - name: Beschikbare Windows-updates installeren en indien nodig herstarten
      ansible.windows.win_updates:
        category_names: "{{ update_categories }}"
        reject_list: "{{ excluded_kbs }}"
        state: installed
        reboot: true
        reboot_timeout: 1200
        log_path: C:\Windows\Temp\ansible_win_updates.log
      register: win_update_result

    - name: Samenvatting van geïnstalleerde updates tonen
      ansible.builtin.debug:
        msg: >-
          Host {{ inventory_hostname }}: {{ win_update_result.installed_update_count }}
          updates geïnstalleerd, reboot uitgevoerd: {{ win_update_result.rebooted }}.

    - name: Controleren of kritieke Windows-services draaien na herstart
      ansible.windows.win_service_info:
        name: W32Time
      register: time_service

    - name: Bevestigen dat W32Time actief is
      ansible.builtin.assert:
        that:
          - time_service.services | length > 0
          - time_service.services[0].state == 'started'
        fail_msg: "Service W32Time draait niet op {{ inventory_hostname }}."
```

Voer eerst een veilige inventarisatie uit met `state: searched` of start wave 1:

```bash change
ansible-playbook -i inventory-win.ini patch-windows-waves.yml -e target_wave=wave1_test
```

## Voorbeeld

```text output
PLAY [Windows Servers patchen in waves] ***************************************

TASK [WinRM-bereikbaarheid controleren vóór patchronde] ***********************
ok: [app-win01.corp.local]
ok: [app-win02.corp.local]

TASK [Beschikbare Windows-updates installeren en indien nodig herstarten] *****
changed: [app-win01.corp.local]
ok: [app-win02.corp.local]

TASK [Samenvatting van geïnstalleerde updates tonen] **************************
ok: [app-win01.corp.local] => {
    "msg": "Host app-win01.corp.local: 3 updates geïnstalleerd, reboot uitgevoerd: True."
}
ok: [app-win02.corp.local] => {
    "msg": "Host app-win02.corp.local: 0 updates geïnstalleerd, reboot uitgevoerd: False."
}
```

## Veelvoorkomende fouten

- **WinRM-fout `Access is denied` bij `win_updates`**: De Windows Update API weigert aanroepen via standaard WinRM zonder geëscaleerde context. Gebruik `become: true` met `become_method: runas` of configureer CredSSP/Kerberos correct op de host.
- **Time-out tijdens grote cumulatieve updates**: Cumulatieve Windows-updates kunnen 15 tot 25 minuten duren tijdens de herstartfase. Stel `reboot_timeout: 1200` (of hoger) in en verhoog zo nodig `ansible_winrm_read_timeout_sec`.
- **Vergeten WSUS-beleid te controleren**: Als een server via Group Policy naar een onbereikbare WSUS-server wijst, rapporteert `win_updates` een foutcode `0x8024402c` of `0x8024401c`. Controleer vooraf de WSUS-bereikbaarheid.
- **Te brede `category_names` in productie**: Het opnemen van `Drivers` of `FeaturePacks` kan onverwachte driver-updates of OS-upgrades veroorzaken op servers. Beperk productie-waves tot beveiligings- en kritieke updates.

## Controle achteraf

Controleer na de patchronde de laatst geïnstalleerde hotfixes en of er geen openstaande herstart meer is:

```bash safe
ansible wave1_test -i inventory-win.ini -m ansible.windows.win_powershell -a "script='Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5 HotFixID, InstalledOn'"
```

---
id: auto-ansible-ssh-hardening-gebruikers-keys
title: SSH-hardening, gebruikersaccounts en authorized_keys beheren met Ansible
category: automatisering
subcategory: Ansible
description: Linux-beheerdersaccounts, publieke SSH-sleutels en een geharde sshd_config veilig en zonder toegangsverlies centraal uitrollen met Ansible.
kind: procedure
platform: Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, OpenSSH, Linux, Jinja2]
tags: [Ansible, SSH, sshd_config, hardening, authorized_key, user, security, validate, handlers, Linux]
wp: [P2-K1-W2, B1-K3-W2]
related: [ansible-handlers-notify-herstart-alleen-bij-wijziging, ansible-roles-templates-jinja2, auto-ansible-ufw-firewalld-regels-beheren, ansible-check-diff-wijzigingen-valideren]
status: practice
errorcodes: []
source: Ansible Posix & Builtin Collection Documentation | https://docs.ansible.com/ansible/latest/collections/ansible/posix/authorized_key_module.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel omgevingen blijven oude gebruikersaccounts, wachtwoordauthenticatie en `PermitRootLogin yes` ongemerkt actief op Linux-servers. Met Ansible beheer je gebruikersaccounts, `authorized_keys` en een geharde `/etc/ssh/sshd_config` vanuit één versiebeheerde bron, inclusief automatische syntaxvalidatie via `sshd -t` zodat een typefout nooit leidt tot een buitensluiting.

## Kernonderdelen en opties

De juiste volgorde van taken is cruciaal: maak eerst het beheerdersaccount aan, plaats de SSH-sleutel en geef `sudo`-rechten, en pas pas daarna `sshd_config` aan. Gebruik `validate: "/usr/sbin/sshd -t -f %s"` op de `template`-taak zodat Ansible een ongeldige configuratie weigert voordat de daemon wordt herladen.

| Module / Parameter | Functie | Veiligheidsaspect |
| --- | --- | --- |
| `ansible.builtin.user` | Maakt gebruikers aan of verwijdert ze (`state: absent`) | Zet `password_lock: true` voor sleutel-only accounts |
| `ansible.posix.authorized_key` | Beheert regels in `~/.ssh/authorized_keys` | `exclusive: true` verwijdert niet-gedeclareerde sleutels |
| `ansible.builtin.template` | Schrijft `/etc/ssh/sshd_config` vanuit Jinja2 | `validate: "/usr/sbin/sshd -t -f %s"` voorkomt fouten |
| `PermitRootLogin no` | Blokkeert directe root-login via SSH | Verplicht aanmelden via persoonlijk account + `sudo` |
| `PasswordAuthentication no` | Schakelt wachtwoordlogin uit | Beschermt tegen brute-force aanvallen |
| `AllowGroups` | Beperkt SSH-toegang tot specifieke Linux-groepen | Bijv. `AllowGroups ssh-admins` |

## Stappenplan en voorbeeldscript

Maak eerst het Jinja2-template `templates/sshd_config.j2` aan met een minimale, geharde configuratie:

```ini
# Beheerd door Ansible - handmatige wijzigingen worden overschreven
Port {{ ssh_port | default(22) }}
Protocol 2
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
PermitEmptyPasswords no
X11Forwarding no
MaxAuthTries 3
LoginGraceTime 30
ClientAliveInterval 300
ClientAliveCountMax 2
AllowGroups {{ ssh_allowed_groups | join(' ') }}
Subsystem sftp /usr/lib/openssh/sftp-server
```

Gebruik daarna het playbook `ssh-hardening.yml` om gebruikers, SSH-sleutels en de geharde configuratie uit te rollen:

```yaml
- name: Gebruikers, SSH-sleutels en sshd_config centraal beheren
  hosts: linux_servers
  become: true

  vars:
    ssh_port: 22
    ssh_allowed_groups:
      - ssh-admins
    managed_users:
      - name: beheerder
        state: present
        groups: [ssh-admins, sudo]
        key_file: files/keys/beheerder.pub
      - name: oud_medewerker
        state: absent

  tasks:
    - name: Groep voor SSH-beheerders aanmaken
      ansible.builtin.group:
        name: ssh-admins
        state: present

    - name: Gebruikersaccounts synchroniseren
      ansible.builtin.user:
        name: "{{ item.name }}"
        state: "{{ item.state }}"
        groups: "{{ item.groups | default(omit) }}"
        append: true
        shell: /bin/bash
        password_lock: true
        remove: "{{ item.state == 'absent' }}"
      loop: "{{ managed_users }}"

    - name: Publieke SSH-sleutels exclusief instellen voor actieve gebruikers
      ansible.posix.authorized_key:
        user: "{{ item.name }}"
        state: present
        key: "{{ lookup('ansible.builtin.file', item.key_file) }}"
        exclusive: true
      loop: "{{ managed_users }}"
      when: item.state == 'present'

    - name: Geharde sshd_config uitrollen met syntaxvalidatie
      ansible.builtin.template:
        src: templates/sshd_config.j2
        dest: /etc/ssh/sshd_config
        owner: root
        group: root
        mode: "0600"
        backup: true
        validate: "/usr/sbin/sshd -t -f %s"
      notify: Herlaad sshd

  handlers:
    - name: Herlaad sshd
      ansible.builtin.systemd_service:
        name: "{{ 'ssh' if ansible_facts['os_family'] == 'Debian' else 'sshd' }}"
        state: reloaded
```

Test eerst met `--check --diff` voordat je wijzigingen toepast:

```bash safe
ansible-playbook -i inventory.ini ssh-hardening.yml --check --diff
```

```bash change
ansible-playbook -i inventory.ini ssh-hardening.yml
```

## Voorbeeld

```text output
TASK [Gebruikersaccounts synchroniseren] **************************************
ok: [app01.intern] => (item={'name': 'beheerder', 'state': 'present', ...})
changed: [app01.intern] => (item={'name': 'oud_medewerker', 'state': 'absent'})

TASK [Publieke SSH-sleutels exclusief instellen voor actieve gebruikers] ******
ok: [app01.intern] => (item={'name': 'beheerder', ...})

TASK [Geharde sshd_config uitrollen met syntaxvalidatie] **********************
changed: [app01.intern]

RUNNING HANDLER [Herlaad sshd] ************************************************
changed: [app01.intern]
```

## Veelvoorkomende fouten

- **Jezelf buitensluiten met `AllowGroups`**: Vergeet je het Ansible-verbindingsaccount (zoals `ansible` of `ubuntu`) toe te voegen aan `ssh_allowed_groups`, dan werkt geen enkele volgende SSH-verbinding meer.
- **Verkeerde servicenaam voor SSH**: Op Debian/Ubuntu heet de systemd-unit vaak `ssh`, terwijl RHEL/Rocky `sshd` gebruikt. Een vaste naam faalt op één van beide distributies.
- **Drop-in bestanden in `/etc/ssh/sshd_config.d/` overschrijven instellingen**: Cloud-images (zoals Ubuntu Cloud-init) plaatsen soms `50-cloud-init.conf` met `PasswordAuthentication yes`. Controleer of je template `Include /etc/ssh/sshd_config.d/*.conf` gebruikt of verwijder conflicterende drop-ins.
- **Verkeerd SFTP-pad op RHEL**: Op RHEL staat `sftp-server` onder `/usr/libexec/openssh/sftp-server` in plaats van `/usr/lib/openssh/sftp-server`. Gebruik `Subsystem sftp internal-sftp` voor maximale portabiliteit.

## Controle achteraf

Test vanuit een tweede terminalvenster (laat je huidige sessie open!) de effectieve `sshd`-configuratie en een nieuwe sleutellogin:

```bash safe
ansible linux_servers -i inventory.ini -b -m ansible.builtin.command -a "sshd -T" | grep -E "permitrootlogin|passwordauthentication|allowgroups"
```

---
id: auto-ansible-ufw-firewalld-regels-beheren
title: Linux-firewalls (ufw en firewalld) zonder lockout beheren met Ansible
category: automatisering
subcategory: Ansible
description: Host-firewalls op Ubuntu (ufw) en RHEL (firewalld) declaratief en veilig configureren zonder je eigen SSH-beheerverbinding te verbreken.
kind: procedure
platform: Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, UFW, firewalld, Linux]
tags: [Ansible, firewall, ufw, firewalld, security, lockout, ssh, netwerk, hardening, Linux]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-ansible-ssh-hardening-gebruikers-keys, auto-ansible-nginx-tls-vhost-uitrol, ansible-check-diff-wijzigingen-valideren, ansible-concept-playbook]
status: practice
errorcodes: []
source: Ansible Community General & Posix Documentation | https://docs.ansible.com/ansible/latest/collections/community/general/ufw_module.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een host-firewall verkleint het aanvalsoppervlak van elke Linux-server door alleen expliciet toegestane poorten open te zetten. Handmatig regels toevoegen leidt echter tot inconsistenties tussen servers of tot een volledige lockout wanneer `default deny` vóór de SSH-regel wordt geactiveerd. Met Ansible dwing je een vaste volgorde af voor zowel `ufw` (Debian/Ubuntu) als `firewalld` (RHEL/Rocky/Alma).

## Kernonderdelen en opties

De gouden regel bij firewall-automatisering is: sta eerst SSH (bij voorkeur beperkt tot het beheernetwerk) toe, voeg daarna de applicatiepoorten toe en activeer pas als allerlaatste het standaard weigeringsbeleid (`default: deny`).

| Module | Doelplatform | Belangrijke parameters |
| --- | --- | --- |
| `community.general.ufw` | Debian / Ubuntu | `rule`, `port`, `proto`, `src`, `direction`, `policy`, `state` |
| `ansible.posix.firewalld` | RHEL / Rocky / Alma | `zone`, `service`, `port`, `rich_rule`, `permanent`, `immediate`, `state` |
| `permanent: true` + `immediate: true` | `firewalld` | Past regel direct toe én bewaart deze na een herstart |
| `src` / `rich_rule` | Beide | Beperkt beheertoegang (SSH) tot één management-subnet |
| `logging: low` | `ufw` | Logt geblokkeerd verkeer zonder de schijf vol te schrijven |

## Stappenplan en voorbeeldscript

Installeer de benodigde collecties op de control node:

```bash safe
ansible-galaxy collection install community.general ansible.posix
```

Gebruik onderstaand playbook `configure-firewall.yml` om zowel `ufw`- als `firewalld`-hosts consistent te beveiligen met SSH beperkt tot het beheersubnet en HTTPS open voor applicatieverkeer:

```yaml
- name: Host-firewalls veilig en zonder lockout configureren
  hosts: webservers
  become: true

  vars:
    mgmt_subnet: "10.20.0.0/24"
    allowed_tcp_ports:
      - 80
      - 443

  tasks:
    # --- UFW op Debian/Ubuntu ---
    - name: UFW-pakket installeren (Debian/Ubuntu)
      ansible.builtin.apt:
        name: ufw
        state: present
      when: ansible_facts['os_family'] == 'Debian'

    - name: SSH toestaan vanaf beheersubnet vóór activeren UFW
      community.general.ufw:
        rule: allow
        port: "22"
        proto: tcp
        src: "{{ mgmt_subnet }}"
        comment: "SSH vanaf beheernetwerk"
      when: ansible_facts['os_family'] == 'Debian'

    - name: Applicatiepoorten toestaan in UFW
      community.general.ufw:
        rule: allow
        port: "{{ item | string }}"
        proto: tcp
      loop: "{{ allowed_tcp_ports }}"
      when: ansible_facts['os_family'] == 'Debian'

    - name: Standaard inkomend verkeer weigeren en UFW activeren
      community.general.ufw:
        state: enabled
        direction: incoming
        policy: deny
        logging: "low"
      when: ansible_facts['os_family'] == 'Debian'

    # --- firewalld op RHEL/Rocky/Alma ---
    - name: Firewalld installeren en starten (RHEL-familie)
      ansible.builtin.dnf:
        name: firewalld
        state: present
      when: ansible_facts['os_family'] == 'RedHat'

    - name: Firewalld-service inschakelen
      ansible.builtin.systemd_service:
        name: firewalld
        state: started
        enabled: true
      when: ansible_facts['os_family'] == 'RedHat'

    - name: SSH via rich rule beperken tot beheersubnet in firewalld
      ansible.posix.firewalld:
        zone: public
        rich_rule: 'rule family="ipv4" source address="{{ mgmt_subnet }}" service name="ssh" accept'
        permanent: true
        immediate: true
        state: enabled
      when: ansible_facts['os_family'] == 'RedHat'

    - name: Applicatiepoorten openen in firewalld
      ansible.posix.firewalld:
        zone: public
        port: "{{ item }}/tcp"
        permanent: true
        immediate: true
        state: enabled
      loop: "{{ allowed_tcp_ports }}"
      when: ansible_facts['os_family'] == 'RedHat'

    - name: Generieke SSH-service uit public zone verwijderen (na rich rule)
      ansible.posix.firewalld:
        zone: public
        service: ssh
        permanent: true
        immediate: true
        state: disabled
      when: ansible_facts['os_family'] == 'RedHat'
```

Voer het playbook uit:

```bash change
ansible-playbook -i inventory.ini configure-firewall.yml
```

## Voorbeeld

```text output
TASK [SSH toestaan vanaf beheersubnet vóór activeren UFW] *********************
changed: [web-ubu01.intern]

TASK [Applicatiepoorten toestaan in UFW] **************************************
changed: [web-ubu01.intern] => (item=80)
changed: [web-ubu01.intern] => (item=443)

TASK [Standaard inkomend verkeer weigeren en UFW activeren] *******************
changed: [web-ubu01.intern]

TASK [SSH via rich rule beperken tot beheersubnet in firewalld] ***************
changed: [web-rhel01.intern]
```

## Veelvoorkomende fouten

- **Verkeerde `mgmt_subnet` door NAT of jump host**: Controleer vooraf welk bron-IP de doelserver ziet (`who` of `echo $SSH_CONNECTION`). Als je via een NAT-gateway of bastion verbindt, moet dat IP-adres binnen `mgmt_subnet` vallen.
- **Alleen `permanent: true` zonder `immediate: true` bij `firewalld`**: De nieuwe SSH rich rule wordt dan pas actief na een reload, waardoor het verwijderen van de generieke `ssh`-service direct je actieve sessie kan afbreken.
- **Docker omzeilt UFW-regels**: Gepubliceerde Docker-poorten (`-p 8080:80`) plaatsen rechtstreeks `iptables`-regels in de `DOCKER`-chain vóór UFW. Bind containers aan `127.0.0.1` wanneer ze achter een reverse proxy draaien.
- **Conflicterende firewall-daemons**: Draai nooit `ufw` en `firewalld` tegelijk op dezelfde machine; beide beheren onderliggende `nftables`/`iptables`-regels en overschrijven elkaars ketens.

## Controle achteraf

Inspecteer de actieve firewallregels op beide besturingssystemen:

```bash safe
ansible webservers -i inventory.ini -b -m ansible.builtin.shell -a "ufw status numbered 2>/dev/null || firewall-cmd --list-all"
```

---
id: auto-ansible-nginx-tls-vhost-uitrol
title: Nginx virtual hosts en TLS uitrollen met Ansible templates en nginx -t
category: automatisering
subcategory: Ansible
description: Nginx reverse-proxy virtual hosts met veilige TLS-instellingen declaratief uitrollen en automatisch valideren met nginx -t vóór reload.
kind: procedure
platform: Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, Nginx, TLS, Jinja2]
tags: [Ansible, Nginx, TLS, SSL, vhost, template, handlers, reverse-proxy, validate, Linux]
wp: [P2-K1-W2, B1-K2-W2]
related: [ansible-roles-templates-jinja2, ansible-handlers-notify-herstart-alleen-bij-wijziging, auto-ansible-ufw-firewalld-regels-beheren, auto-ansible-docker-compose-deployment]
status: practice
errorcodes: []
source: Ansible Builtin Template Documentation | https://docs.ansible.com/ansible/latest/collections/ansible/builtin/template_module.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een kleine syntaxfout in een Nginx-configuratiebestand kan een hele webserver offline halen als de service blind wordt herstart. Door virtual hosts met Jinja2-templates te genereren en vóór elke reload automatisch `nginx -t` uit te voeren, rol je nieuwe websites en TLS-instellingen veilig, herhaalbaar en zonder downtime uit.

## Kernonderdelen en opties

Bij het beheren van Nginx met Ansible combineer je drie bouwstenen: een gestructureerde lijst van virtual hosts in variabelen, een herbruikbaar Jinja2-template met moderne TLS-protocollen (TLS 1.2 en TLS 1.3), en een handler die `nginx -t` draait en daarna een graceful `reloaded` uitvoert.

| Onderdeel | Functie | Voordeel |
| --- | --- | --- |
| `ansible.builtin.template` | Genereert `.conf`-bestanden per vhost | Eén sjabloon voor tientallen domeinen |
| `ssl_protocols TLSv1.2 TLSv1.3;` | Schakelt verouderde TLS 1.0/1.1 uit | Voldoet aan moderne beveiligingsrichtlijnen |
| `nginx -t` vóór reload | Valideert volledige Nginx-configuratie | Voorkomt uitval bij ongeldige syntax of ontbrekend certificaat |
| `state: reloaded` | Laadt configuratie zonder actieve sessies te verbreken | Zero-downtime uitrol van nieuwe vhosts |
| `backup: true` | Bewaart vorige versie op de doelserver | Snelle rollback bij onverwacht gedrag |

## Stappenplan en voorbeeldscript

Maak het Jinja2-template `templates/nginx-vhost.conf.j2` aan met automatische HTTP-naar-HTTPS-omleiding en reverse-proxy headers:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name {{ item.server_name }};
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name {{ item.server_name }};

    ssl_certificate     {{ item.ssl_cert }};
    ssl_certificate_key {{ item.ssl_key }};
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers off;
    ssl_session_cache   shared:SSL:10m;
    ssl_session_timeout 1d;

    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;

    location / {
        proxy_pass {{ item.backend_url }};
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Rol de virtual hosts uit met het playbook `deploy-nginx-vhosts.yml`:

```yaml
- name: Nginx virtual hosts en TLS-configuratie uitrollen
  hosts: webservers
  become: true

  vars:
    nginx_vhosts:
      - name: portaal
        server_name: portaal.voorbeeld.nl
        backend_url: http://127.0.0.1:8080
        ssl_cert: /etc/ssl/certs/portaal.voorbeeld.nl.crt
        ssl_key: /etc/ssl/private/portaal.voorbeeld.nl.key

  tasks:
    - name: Nginx installeren
      ansible.builtin.package:
        name: nginx
        state: present

    - name: Virtual host configuraties genereren
      ansible.builtin.template:
        src: templates/nginx-vhost.conf.j2
        dest: "/etc/nginx/conf.d/{{ item.name }}.conf"
        owner: root
        group: root
        mode: "0644"
        backup: true
      loop: "{{ nginx_vhosts }}"
      notify: Valideer en herlaad Nginx

    - name: Zorgen dat Nginx draait en bij boot start
      ansible.builtin.systemd_service:
        name: nginx
        state: started
        enabled: true

  handlers:
    - name: Valideer Nginx-configuratie
      ansible.builtin.command:
        cmd: nginx -t
      changed_when: false
      listen: Valideer en herlaad Nginx

    - name: Herlaad Nginx-service
      ansible.builtin.systemd_service:
        name: nginx
        state: reloaded
      listen: Valideer en herlaad Nginx
```

Voer het playbook eerst in `--check --diff` modus uit en rol daarna uit:

```bash safe
ansible-playbook -i inventory.ini deploy-nginx-vhosts.yml --check --diff
```

```bash change
ansible-playbook -i inventory.ini deploy-nginx-vhosts.yml
```

## Voorbeeld

```text output
TASK [Virtual host configuraties genereren] ***********************************
changed: [web01.intern] => (item={'name': 'portaal', 'server_name': 'portaal.voorbeeld.nl', ...})

RUNNING HANDLER [Valideer Nginx-configuratie] *********************************
ok: [web01.intern]

RUNNING HANDLER [Herlaad Nginx-service] ***************************************
changed: [web01.intern]
```

## Veelvoorkomende fouten

- **`validate: "nginx -t -c %s"` gebruiken op een vhost-bestand**: Een los vhost-bestand in `conf.d/` bevat geen `events {}` en `http {}`-blok, waardoor `nginx -t -c %s` altijd faalt. Valideer daarom de volledige configuratie met `nginx -t` in een handler vóór de reload.
- **Ontbrekend TLS-certificaat bij eerste uitrol**: Als `ssl_cert` of `ssl_key` nog niet op de server staat, faalt `nginx -t`. Zorg dat certificaat-uitrol (bijv. via Certbot of Vault) vóór de vhost-taak plaatsvindt.
- **SELinux blokkeert `proxy_pass` op RHEL/Rocky**: Op RHEL-systemen blokkeert SELinux standaard uitgaande proxyverbindingen van Nginx. Zet de boolean `httpd_can_network_connect` aan met `ansible.posix.seboolean`.
- **Verouderde symlinks in `sites-enabled`**: Op Ubuntu staan standaard vhosts in `/etc/nginx/sites-enabled/`. Verwijder de standaard `default`-site als deze conflicteert op poort 80.

## Controle achteraf

Controleer zowel de Nginx-syntax als de actieve TLS-versie en HTTP-naar-HTTPS-omleiding:

```bash safe
ansible webservers -i inventory.ini -b -m ansible.builtin.command -a "nginx -t"
curl -I --resolve portaal.voorbeeld.nl:443:127.0.0.1 https://portaal.voorbeeld.nl
```

---
id: auto-ansible-postgresql-mysql-beheer
title: Databases, gebruikers en rechten declaratief beheren met Ansible
category: automatisering
subcategory: Ansible
description: PostgreSQL- en MySQL/MariaDB-databases, applicatiegebruikers en minimale rechten idempotent en veilig beheren met community.postgresql en community.mysql.
kind: procedure
platform: Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, PostgreSQL, MySQL, MariaDB]
tags: [Ansible, PostgreSQL, MySQL, MariaDB, database, rechten, community.postgresql, community.mysql, no_log, Vault]
wp: [P2-K1-W2, B1-K2-W2]
related: [ansible-vault-geheimen-beheren, auto-ansible-lookup-plugins-env-vault-file, auto-ansible-docker-compose-deployment, ansible-concept-playbook]
status: practice
errorcodes: []
source: Ansible Community PostgreSQL & MySQL Documentation | https://docs.ansible.com/ansible/latest/collections/community/postgresql/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het handmatig aanmaken van databases en `GRANT`-statements via `psql` of `mysql` leidt snel tot overmatige rechten (zoals `ALL PRIVILEGES ON *.*`), ontbrekende documentatie en fouten bij het opnieuw opbouwen van omgevingen. Met de collecties `community.postgresql` en `community.mysql` leg je databases, gebruikers en least-privilege rechten declaratief en herhaalbaar vast.

## Kernonderdelen en opties

Beide databasecollecties vereisen een Python-driver op de doelserver (`python3-psycopg2` voor PostgreSQL en `python3-pymysql` voor MySQL/MariaDB). Voor PostgreSQL voer je taken standaard uit via `become_user: postgres` over de lokale Unix-socket; voor MySQL/MariaDB verbind je via `login_unix_socket` of een beschermd `.my.cnf`-bestand.

| Module | Collectie | Functie |
| --- | --- | --- |
| `postgresql_db` | `community.postgresql` | Maakt een PostgreSQL-database aan of verwijdert deze |
| `postgresql_user` | `community.postgresql` | Beheert database-rollen en wachtwoorden |
| `postgresql_privs` | `community.postgresql` | Kent gerichte tabel-, schema- of database-rechten toe |
| `mysql_db` | `community.mysql` | Maakt een MySQL/MariaDB-database aan met gekozen encoding |
| `mysql_user` | `community.mysql` | Beheert MySQL-gebruikers, host-restricties en `priv`-strings |
| `no_log: true` | Ansible Core | Voorkomt dat databasewachtwoorden in logs of stdout verschijnen |

## Stappenplan en voorbeeldscript

Installeer eerst de benodigde Ansible-collecties op de control node:

```bash safe
ansible-galaxy collection install community.postgresql community.mysql
```

Gebruik onderstaand playbook `manage-databases.yml`. Wachtwoorden komen uit Ansible Vault (bijvoorbeeld `vault_pg_app_password` en `vault_mysql_app_password`), nooit in platte tekst in het playbook.

```yaml
- name: PostgreSQL- en MySQL-databases declaratief beheren
  hosts: db_servers
  become: true

  vars:
    pg_db_name: portaal_prod
    pg_app_user: portaal_app
    mysql_db_name: inventaris_prod
    mysql_app_user: inventaris_app

  tasks:
    - name: Python PostgreSQL-driver installeren (Debian/Ubuntu)
      ansible.builtin.apt:
        name: python3-psycopg2
        state: present
      when: "'postgres_servers' in group_names"

    - name: PostgreSQL-database aanmaken
      become_user: postgres
      community.postgresql.postgresql_db:
        name: "{{ pg_db_name }}"
        encoding: UTF8
        state: present
      when: "'postgres_servers' in group_names"

    - name: PostgreSQL applicatiegebruiker aanmaken
      become_user: postgres
      community.postgresql.postgresql_user:
        name: "{{ pg_app_user }}"
        password: "{{ vault_pg_app_password }}"
        state: present
      no_log: true
      when: "'postgres_servers' in group_names"

    - name: Minimale rechten toekennen op PostgreSQL-database
      become_user: postgres
      community.postgresql.postgresql_privs:
        db: "{{ pg_db_name }}"
        role: "{{ pg_app_user }}"
        type: database
        privs: CONNECT,TEMP
        state: present
      when: "'postgres_servers' in group_names"

    - name: Python MySQL-driver installeren (Debian/Ubuntu)
      ansible.builtin.apt:
        name: python3-pymysql
        state: present
      when: "'mysql_servers' in group_names"

    - name: MySQL/MariaDB-database aanmaken
      community.mysql.mysql_db:
        name: "{{ mysql_db_name }}"
        encoding: utf8mb4
        collation: utf8mb4_unicode_ci
        login_unix_socket: /run/mysqld/mysqld.sock
        state: present
      when: "'mysql_servers' in group_names"

    - name: MySQL-gebruiker met beperkte rechten aanmaken
      community.mysql.mysql_user:
        name: "{{ mysql_app_user }}"
        host: "10.20.10.%"
        password: "{{ vault_mysql_app_password }}"
        priv: "{{ mysql_db_name }}.*:SELECT,INSERT,UPDATE,DELETE"
        login_unix_socket: /run/mysqld/mysqld.sock
        state: present
      no_log: true
      when: "'mysql_servers' in group_names"
```

Voer het playbook uit met je Vault-wachtwoordbestand:

```bash change
ansible-playbook -i inventory.ini manage-databases.yml --vault-password-file ~/.vault_pass
```

## Voorbeeld

```text output
TASK [PostgreSQL-database aanmaken] *******************************************
changed: [pg01.intern]

TASK [PostgreSQL applicatiegebruiker aanmaken] ********************************
changed: [pg01.intern]

TASK [Minimale rechten toekennen op PostgreSQL-database] **********************
changed: [pg01.intern]

TASK [MySQL/MariaDB-database aanmaken] ****************************************
changed: [mysql01.intern]

TASK [MySQL-gebruiker met beperkte rechten aanmaken] **************************
changed: [mysql01.intern]
```

## Veelvoorkomende fouten

- **Ontbrekende Python-driver op de doelhost**: Fouten als `The psycopg2 module is required` of `PyMySQL is required` ontstaan omdat de driver op de *managed node* (niet alleen de control node) geïnstalleerd moet zijn in dezelfde Python-interpreter die Ansible gebruikt.
- **Tijdelijk bestand niet leesbaar bij `become_user: postgres`**: Ansible schrijft soms tijdelijke bestanden die gebruiker `postgres` niet kan lezen. Installeer `acl` op de doelserver of zet `allow_world_readable_tmpfiles` uit en gebruik POSIX ACL's.
- **Verkeerd Unix-socketpad bij MySQL/MariaDB**: Op Debian/Ubuntu is het socket meestal `/run/mysqld/mysqld.sock`, maar op RHEL/Rocky vaak `/var/lib/mysql/mysql.sock`. Controleer dit vooraf met `mysqladmin variables | grep socket`.
- **Wachtwoorden zichtbaar in CI-logs**: Zonder `no_log: true` op gebruikerstaken worden wachtwoorden uit Vault bij `-vvv` of foutmeldingen zichtbaar in de uitvoer.

## Controle achteraf

Controleer of de databases en beperkte rechten correct zijn ingesteld:

```bash safe
ansible postgres_servers -i inventory.ini -b --become-user postgres -m ansible.builtin.command -a "psql -c '\l' -c '\du'"
ansible mysql_servers -i inventory.ini -b -m ansible.builtin.command -a "mysql -e \"SHOW GRANTS FOR 'inventaris_app'@'10.20.10.%';\""
```

---
id: auto-ansible-docker-compose-deployment
title: Docker Engine en Docker Compose-stacks uitrollen met community.docker
category: automatisering
subcategory: Ansible
description: Docker Engine installeren en Docker Compose v2-stacks idempotent uitrollen, bijwerken en gezondheidsstatus controleren met community.docker.
kind: procedure
platform: Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, Docker, Docker Compose, Linux]
tags: [Ansible, Docker, docker_compose_v2, community.docker, containers, deployment, idempotent, stack, Linux, YAML]
wp: [P2-K1-W2, B1-K2-W2]
related: [ansible-roles-templates-jinja2, auto-ansible-nginx-tls-vhost-uitrol, auto-ansible-ufw-firewalld-regels-beheren, ansible-check-diff-wijzigingen-valideren]
status: practice
errorcodes: []
source: Ansible Community Docker Collection Documentation | https://docs.ansible.com/ansible/latest/collections/community/docker/docker_compose_v2_module.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Containerapplicaties handmatig bijwerken met `docker compose pull && docker compose up -d` via SSH is foutgevoelig en lastig te reproduceren over meerdere omgevingen. Met de module `community.docker.docker_compose_v2` beheer je zowel de configuratiebestanden als de volledige levenscyclus van je Compose-stack idempotent vanuit Ansible.

## Kernonderdelen en opties

De oudere module `community.docker.docker_compose` ondersteunt alleen het uitgefaseerde Docker Compose v1 (`docker-compose`). Gebruik voor moderne omgevingen altijd `community.docker.docker_compose_v2`, die rechtstreeks samenwerkt met de `docker compose`-CLI-plugin.

| Parameter / Onderdeel | Functie | Aanbevolen instelling |
| --- | --- | --- |
| `project_src` | Map op de doelhost met `compose.yml` | Bijv. `/opt/stacks/app` |
| `state` | Gewenste status van de stack | `present` (actief), `absent` (verwijderd), `restarted` |
| `pull` | Bepaalt wanneer images worden opgehaald | `missing` (standaard) of `always` bij nieuwe release |
| `remove_orphans` | Verwijdert containers van oude services uit `compose.yml` | `true` voorkomt achtergebleven containers |
| `wait` + `wait_timeout` | Wacht tot `healthcheck` van containers gezond is | `wait: true`, `wait_timeout: 120` |
| `docker-compose-plugin` | Officiële Docker Compose v2 CLI-plugin | Vervangt het verouderde Python-pakket `docker-compose` |

## Stappenplan en voorbeeldscript

Installeer de `community.docker`-collectie op de control node:

```bash safe
ansible-galaxy collection install community.docker
```

Maak een sjabloon `templates/compose.yml.j2` voor de applicatiestack (let op het binden op `127.0.0.1` achter een reverse proxy):

```yaml
services:
  web:
    image: "nginx:{{ app_nginx_tag }}"
    restart: unless-stopped
    ports:
      - "127.0.0.1:8080:80"
    volumes:
      - ./html:/usr/share/nginx/html:ro
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost/"]
      interval: 15s
      timeout: 5s
      retries: 3
```

Rol Docker en de Compose-stack uit met `deploy-docker-stack.yml`:

```yaml
- name: Docker Engine en Docker Compose-stack idempotent uitrollen
  hosts: docker_hosts
  become: true

  vars:
    stack_dir: /opt/stacks/portaal
    app_nginx_tag: "1.27-alpine"

  tasks:
    - name: Docker Engine en Compose v2 plugin installeren (Ubuntu/Debian)
      ansible.builtin.apt:
        name:
          - docker.io
          - docker-compose-plugin
        state: present
        update_cache: true
      when: ansible_facts['os_family'] == 'Debian'

    - name: Docker-daemon starten en inschakelen bij boot
      ansible.builtin.systemd_service:
        name: docker
        state: started
        enabled: true

    - name: Stack-mappen aanmaken
      ansible.builtin.file:
        path: "{{ item }}"
        state: directory
        owner: root
        group: root
        mode: "0755"
      loop:
        - "{{ stack_dir }}"
        - "{{ stack_dir }}/html"

    - name: Compose-bestand genereren vanuit template
      ansible.builtin.template:
        src: templates/compose.yml.j2
        dest: "{{ stack_dir }}/compose.yml"
        owner: root
        group: root
        mode: "0640"

    - name: Docker Compose-stack uitrollen en wachten op healthchecks
      community.docker.docker_compose_v2:
        project_src: "{{ stack_dir }}"
        state: present
        pull: missing
        remove_orphans: true
        wait: true
        wait_timeout: 120
      register: compose_result

    - name: Status van containeracties tonen
      ansible.builtin.debug:
        var: compose_result.actions
```

Voer het playbook uit:

```bash change
ansible-playbook -i inventory.ini deploy-docker-stack.yml
```

## Voorbeeld

```text output
TASK [Compose-bestand genereren vanuit template] ******************************
changed: [docker01.intern]

TASK [Docker Compose-stack uitrollen en wachten op healthchecks] **************
changed: [docker01.intern]

TASK [Status van containeracties tonen] ***************************************
ok: [docker01.intern] => {
    "compose_result.actions": [
        {
            "id": "portaal-web-1",
            "status": "Started",
            "what": "container"
        }
    ]
}
```

## Veelvoorkomende fouten

- **Gebruik van `:latest` tag zonder `pull: always`**: Met `pull: missing` en `:latest` merkt Ansible niet dat er een nieuwere image in de registry staat. Pin altijd op specifieke versietags (zoals `1.27-alpine`) voor reproduceerbare deployments.
- **Ontbrekende `curl` in Alpine-images bij `healthcheck`**: Minimale Alpine-images bevatten standaard geen `curl`, waardoor `wait: true` na `wait_timeout` faalt. Gebruik `wget -qO- http://localhost/` of een ingebouwde healthcheck-binary van de applicatie.
- **Te oude `docker compose`-versie op de doelhost**: `community.docker.docker_compose_v2` vereist Docker Compose v2.18+ voor volledige ondersteuning van JSON-uitvoer en `wait`. Installeer bij voorkeur uit de officiële Docker-repository als het distro-pakket te oud is.
- **Geheimen rechtstreeks in `compose.yml`**: Sla API-sleutels of databasewachtwoorden op in een `.env`-bestand met `mode: "0600"` dat vanuit Ansible Vault wordt gegenereerd met `no_log: true`.

## Controle achteraf

Controleer de status en healthchecks van alle draaiende containers in de stack:

```bash safe
ansible docker_hosts -i inventory.ini -b -m ansible.builtin.command -a "docker compose -f /opt/stacks/portaal/compose.yml ps"
```

---
id: auto-ansible-monitoring-node-exporter-uitrol
title: Prometheus node_exporter en Zabbix-agents uitrollen met Ansible
category: automatisering
subcategory: Ansible
description: Prometheus node_exporter en Zabbix-agents uniform, veilig en zonder handwerk installeren en configureren op alle Linux-servers met Ansible.
kind: procedure
platform: Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, Prometheus, Zabbix, Linux]
tags: [Ansible, monitoring, node_exporter, Prometheus, Zabbix, agent, systemd, metrics, observability, Linux]
wp: [P2-K1-W2, B1-K2-W1]
related: [auto-ansible-ufw-firewalld-regels-beheren, ansible-handlers-notify-herstart-alleen-bij-wijziging, ansible-roles-templates-jinja2, auto-ansible-linux-patching-reboot-veilig]
status: practice
errorcodes: []
source: Prometheus Node Exporter & Zabbix Agent Documentation | https://prometheus.io/docs/guides/node-exporter/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Nieuwe servers die zonder monitoring in productie gaan veroorzaken blinde vlekken bij schijfruimte-, geheugen- of CPU-incidenten. Door zowel Prometheus `node_exporter` (poort `9100`) als de Zabbix-agent (`zabbix-agent2`, poort `10050`) via één gestandaardiseerd Ansible-playbook uit te rollen, rapporteert elke server direct na provisioning betrouwbare metrics.

## Kernonderdelen en opties

Bij het uitrollen van monitoring-agents zijn drie zaken essentieel: draai de agent onder een niet-bevoorrecht systeemaccount, bind of beperk de netwerktoegang tot de monitoring-server, en herstart de service alleen via handlers wanneer de configuratie wijzigt.

| Component | Standaardpoort | Belangrijkste instelling |
| --- | --- | --- |
| `node_exporter` | `9100/tcp` | `--web.listen-address=<beheer-ip>:9100` beperkt blootstelling |
| `zabbix-agent2` | `10050/tcp` | `Server=` en `ServerActive=` wijzen naar de Zabbix-server/proxy |
| `ansible.builtin.systemd_service` | n.v.t. | Zorgt voor automatisch opstarten (`enabled: true`) |
| `ansible.builtin.template` | n.v.t. | Vult `Hostname={{ inventory_hostname }}` consistent in |
| Firewall-beperking | `9100` / `10050` | Sta verkeer uitsluitend toe vanaf het IP van de monitoring-server |

## Stappenplan en voorbeeldscript

Maak een configuratietemplate `templates/zabbix_agent2.conf.j2` aan:

```ini
PidFile=/run/zabbix/zabbix_agent2.pid
LogFile=/var/log/zabbix/zabbix_agent2.log
LogFileSize=10
Server={{ zabbix_server_ip }}
ServerActive={{ zabbix_server_ip }}
Hostname={{ inventory_hostname }}
Include=/etc/zabbix/zabbix_agent2.d/*.conf
```

Gebruik onderstaand playbook `deploy-monitoring-agents.yml` om beide agents te installeren, te configureren en te starten op Debian/Ubuntu-hosts:

```yaml
- name: Prometheus node_exporter en Zabbix-agent2 uitrollen
  hosts: linux_servers
  become: true

  vars:
    monitoring_server_ip: "10.20.5.10"
    zabbix_server_ip: "10.20.5.11"
    node_exporter_listen_addr: "{{ ansible_facts['default_ipv4']['address'] }}:9100"

  tasks:
    - name: Prometheus node_exporter en Zabbix-agent2 installeren
      ansible.builtin.apt:
        name:
          - prometheus-node-exporter
          - zabbix-agent2
        state: present
        update_cache: true
      when: ansible_facts['os_family'] == 'Debian'

    - name: Luisteradres van prometheus-node-exporter beperken
      ansible.builtin.lineinfile:
        path: /etc/default/prometheus-node-exporter
        regexp: '^ARGS='
        line: 'ARGS="--web.listen-address={{ node_exporter_listen_addr }}"'
        create: true
        mode: "0644"
      notify: Herstart node_exporter

    - name: Zabbix-agent2 configuratie uitrollen
      ansible.builtin.template:
        src: templates/zabbix_agent2.conf.j2
        dest: /etc/zabbix/zabbix_agent2.conf
        owner: root
        group: zabbix
        mode: "0640"
      notify: Herstart zabbix-agent2

    - name: Monitoring-services starten en inschakelen
      ansible.builtin.systemd_service:
        name: "{{ item }}"
        state: started
        enabled: true
      loop:
        - prometheus-node-exporter
        - zabbix-agent2

    - name: Firewall-toegang beperken tot monitoring-servers (UFW)
      community.general.ufw:
        rule: allow
        port: "{{ item.port }}"
        proto: tcp
        src: "{{ item.src }}"
      loop:
        - { port: "9100", src: "{{ monitoring_server_ip }}" }
        - { port: "10050", src: "{{ zabbix_server_ip }}" }
      when: ansible_facts['os_family'] == 'Debian'

  handlers:
    - name: Herstart node_exporter
      ansible.builtin.systemd_service:
        name: prometheus-node-exporter
        state: restarted

    - name: Herstart zabbix-agent2
      ansible.builtin.systemd_service:
        name: zabbix-agent2
        state: restarted
```

Voer het playbook uit:

```bash change
ansible-playbook -i inventory.ini deploy-monitoring-agents.yml
```

## Voorbeeld

```text output
TASK [Prometheus node_exporter en Zabbix-agent2 installeren] ******************
changed: [app01.intern]

TASK [Luisteradres van prometheus-node-exporter beperken] *********************
changed: [app01.intern]

TASK [Zabbix-agent2 configuratie uitrollen] ***********************************
changed: [app01.intern]

RUNNING HANDLER [Herstart node_exporter] **************************************
changed: [app01.intern]

RUNNING HANDLER [Herstart zabbix-agent2] **************************************
changed: [app01.intern]
```

## Veelvoorkomende fouten

- **`node_exporter` open op `0.0.0.0:9100` zonder firewall**: Standaard luistert `node_exporter` op alle interfaces zonder authenticatie en lekt het systeemdetails zoals kernelversies en draaiende services. Beperk altijd zowel `--web.listen-address` als de firewallregels.
- **`Hostname` mismatch in Zabbix**: Als `Hostname=` in `zabbix_agent2.conf` niet exact overeenkomt met de hostnaam in de Zabbix-frontend, weigert de Zabbix-server actieve checks.
- **Oude versie van `zabbix-agent2` in standaard distro-repo**: Sommige Linux-distributies leveren een verouderde Zabbix-agent die niet past bij een nieuwere Zabbix-server. Voeg indien nodig eerst de officiële Zabbix-repository toe met `ansible.builtin.deb822_repository` of `ansible.builtin.yum_repository`.
- **Vergeten poorten te testen vanaf de monitoring-server**: Een draaiende service op de host garandeert niet dat netwerkfirewalls tussen VLAN's verkeer doorlaten.

## Controle achteraf

Verifieer dat beide endpoints lokaal antwoorden met geldige metrics en agent-informatie:

```bash safe
ansible linux_servers -i inventory.ini -m ansible.builtin.shell -a "curl -sf http://$(hostname -I | awk '{print $1}'):9100/metrics | head -n 5 && zabbix_agent2 -t agent.ping"
```

---
id: auto-ansible-lookup-plugins-env-vault-file
title: Gegevens dynamisch inlezen met Ansible lookup plugins
category: automatisering
subcategory: Ansible
description: Omgevingsvariabelen, lokale bestanden, gegenereerde wachtwoorden en HashiCorp Vault-geheimen veilig inlezen met Ansible lookup plugins.
kind: reference
platform: Platformonafhankelijk / Ansible
difficulty: gevorderd
tech: [Ansible, HashiCorp Vault, Jinja2, Python]
tags: [Ansible, lookup, env, file, password, hashi_vault, secrets, Jinja2, control-node, automatisering]
wp: [P2-K1-W2, B1-K3-W2]
related: [ansible-vault-geheimen-beheren, auto-ansible-postgresql-mysql-beheer, auto-ansible-ssh-hardening-gebruikers-keys, ansible-roles-templates-jinja2]
status: practice
errorcodes: []
source: Ansible Lookup Plugins Documentation | https://docs.ansible.com/ansible/latest/plugins/lookup.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hardcoded paden, publieke sleutels of wachtwoorden in playbooks maken automatisering onveilig en moeilijk onderhoudbaar. Met Ansible lookup plugins lees je dynamisch gegevens in vanaf de **Ansible control node** — zoals CI/CD-omgevingsvariabelen (`env`), bestanden (`file`), automatisch gegenereerde wachtwoorden (`password`) en geheimen uit HashiCorp Vault (`hashi_vault`).

## Kernonderdelen en opties

Een cruciaal principe: elke `lookup()`-aanroep wordt altijd uitgevoerd op de **control node**, niet op de doelserver (managed node). Gebruik voor betrouwbaarheid de volledige naam (FQCN) en voeg bij gevoelige gegevens altijd `no_log: true` toe aan de taak.

| Lookup plugin | Collectie | Doel | Voorbeeldgebruik |
| --- | --- | --- | --- |
| `ansible.builtin.env` | Builtin | Leest omgevingsvariabele van control node | `lookup('ansible.builtin.env', 'DEPLOY_ENV', default='staging')` |
| `ansible.builtin.file` | Builtin | Leest inhoud van een tekstbestand | Publieke SSH-sleutels of TLS-certificaten inladen |
| `ansible.builtin.password` | Builtin | Genereert en bewaart willekeurig wachtwoord | Idempotente lokale wachtwoordgeneratie per host |
| `community.hashi_vault.hashi_vault` | `community.hashi_vault` | Haalt secrets op uit HashiCorp Vault KV | API-tokens en databasewachtwoorden op runtime ophalen |
| `query()` vs `lookup()` | Builtin | `query()` geeft altijd een lijst terug; `lookup()` een string | Gebruik `query()` binnen `loop:` voor voorspelbare iteratie |

## Stappenplan en voorbeeldscript

Installeer voor HashiCorp Vault de collectie en de Python-client `hvac` op de control node:

```bash safe
ansible-galaxy collection install community.hashi_vault
pip install hvac
```

Onderstaand playbook `demo-lookups.yml` laat de vier veelgebruikte lookup plugins zien in een veilige praktijkopzet:

```yaml
- name: Dynamische gegevens en geheimen inlezen met lookup plugins
  hosts: app_servers
  become: true

  vars:
    deploy_env: "{{ lookup('ansible.builtin.env', 'DEPLOY_ENV', default='acceptatie') }}"
    vault_addr: "{{ lookup('ansible.builtin.env', 'VAULT_ADDR', default='https://vault.intern:8200') }}"
    vault_token: "{{ lookup('ansible.builtin.env', 'VAULT_TOKEN') }}"
    admin_pubkey: "{{ lookup('ansible.builtin.file', 'files/keys/beheerder.pub') }}"
    local_service_secret: >-
      {{ lookup('ansible.builtin.password',
         'credentials/' + inventory_hostname + '_svc_pass length=24 chars=ascii_letters,digits') }}

  tasks:
    - name: Omgevingsnaam tonen (veilig, geen geheim)
      ansible.builtin.debug:
        msg: "Uitrol voor omgeving: {{ deploy_env }} met sleutel-lengte {{ admin_pubkey | length }}"

    - name: Applicatiegeheim ophalen uit HashiCorp Vault (KV v2)
      ansible.builtin.set_fact:
        db_credentials: >-
          {{ lookup('community.hashi_vault.hashi_vault',
             'secret=secret/data/portaal/' + deploy_env,
             url=vault_addr,
             token=vault_token) }}
      no_log: true

    - name: Applicatieconfiguratie schrijven met opgehaalde geheimen
      ansible.builtin.copy:
        dest: /etc/portaal/secrets.env
        owner: root
        group: root
        mode: "0600"
        content: |
          APP_ENV={{ deploy_env }}
          DB_USER={{ db_credentials.data.username }}
          DB_PASS={{ db_credentials.data.password }}
          INTERNAL_SECRET={{ local_service_secret }}
      no_log: true
```

Stel op de control node de benodigde omgevingsvariabelen in (met placeholders voor je eigen Vault-token) en draai het playbook:

```bash change
export DEPLOY_ENV="productie"
export VAULT_ADDR="https://vault.intern:8200"
export VAULT_TOKEN="<VAULT_TOKEN>"
ansible-playbook -i inventory.ini demo-lookups.yml
```

## Voorbeeld

```text output
TASK [Omgevingsnaam tonen (veilig, geen geheim)] ******************************
ok: [app01.intern] => {
    "msg": "Uitrol voor omgeving: productie met sleutel-lengte 402"
}

TASK [Applicatiegeheim ophalen uit HashiCorp Vault (KV v2)] *******************
ok: [app01.intern]

TASK [Applicatieconfiguratie schrijven met opgehaalde geheimen] ***************
changed: [app01.intern]
```

## Veelvoorkomende fouten

- **Denken dat `file`-lookup op de doelserver zoekt**: `lookup('ansible.builtin.file', '/etc/hostname')` leest `/etc/hostname` van de *control node*, niet van de remote host. Gebruik `ansible.builtin.slurp` om bestanden van een doelserver op te halen.
- **Lege string bij ontbrekende omgevingsvariabele**: `lookup('ansible.builtin.env', 'ONBEKEND')` geeft zonder `default=` een lege string terug en faalt niet automatisch. Voeg altijd een `assert`-taak toe voor verplichte variabelen.
- **Vergeten `/data/` in het pad bij Vault KV v2**: Bij HashiCorp Vault KV versie 2 hoort `/data/` na de mountnaam (bijv. `secret/data/portaal/productie`), anders geeft Vault een `404` of leeg resultaat.
- **Wachtwoordbestand van `password`-lookup in Git committen**: De `password`-lookup schrijft gegenereerde wachtwoorden naar een lokaal bestand op de control node. Voeg `credentials/` toe aan `.gitignore` of versleutel deze met Ansible Vault.

## Controle achteraf

Controleer op de doelserver of het geheimenbestand strikte bestandsrechten (`0600`) heeft zonder de inhoud te printen:

```bash safe
ansible app_servers -i inventory.ini -b -m ansible.builtin.stat -a "path=/etc/portaal/secrets.env" | grep -E "mode|pw_name|exists"
```

---
id: auto-ansible-callback-plugins-logging-json
title: Ansible-uitvoer gestructureerd loggen en timings meten met callback plugins
category: automatisering
subcategory: Ansible
description: Playbook-uitvoer leesbaarder maken, traagste taken meten en machineleesbare JSON-logs genereren met callback plugins zoals profile_tasks, yaml en json.
kind: reference
platform: Platformonafhankelijk / Ansible
difficulty: gemiddeld
tech: [Ansible, JSON, YAML, CI/CD]
tags: [Ansible, callback, profile_tasks, timer, json, yaml, logging, troubleshooting, performance, CI/CD]
wp: [P2-K1-W2, B1-K2-W1]
related: [ansible-concept-playbook, ansible-check-diff-wijzigingen-valideren, ansible-adhoc-commando-inventory-modules, auto-ansible-linux-patching-reboot-veilig]
status: practice
errorcodes: []
source: Ansible Callback Plugins Documentation | https://docs.ansible.com/ansible/latest/plugins/callback.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard toont `ansible-playbook` compacte enkelregelige JSON-objecten zonder taaktijden, waardoor lange CI/CD-runs en foutmeldingen lastig te analyseren zijn. Met Ansible callback plugins schakel je zonder één regel playbook-code aan te passen over naar leesbare YAML-uitvoer, automatische prestatiemetingen per taak (`profile_tasks`) of volledig machineleesbare JSON-rapporten voor logverwerking en auditing.

## Kernonderdelen en opties

Ansible onderscheidt drie typen callback plugins: **stdout** (slechts één tegelijk actief, bepaalt de terminalopmaak), **aggregate** (meerdere tegelijk mogelijk, zoals `timer` en `profile_tasks`) en **notification** (stuurt gebeurtenissen naar externe systemen).

| Plugin | Type | Collectie | Praktisch nut |
| --- | --- | --- | --- |
| `ansible.builtin.default` (`result_format=yaml`) | stdout | Builtin | Leesbare, meerregelige YAML-uitvoer bij fouten en `debug` |
| `ansible.builtin.json` | stdout | Builtin | Volledige run als geldig JSON-document voor scripts of SIEM |
| `ansible.posix.profile_tasks` | aggregate | `ansible.posix` | Toont per taak de uitvoertijd en een top-20 van traagste taken |
| `ansible.posix.timer` | aggregate | `ansible.posix` | Toont de totale looptijd van de hele playbook-run |
| `community.general.log_plays` | notification | `community.general` | Schrijft per host een apart auditlogbestand weg |

## Stappenplan en voorbeeldscript

Installeer eerst `ansible.posix` (voor `profile_tasks` en `timer`) op de control node:

```bash safe
ansible-galaxy collection install ansible.posix
```

Configureer in `ansible.cfg` een leesbare standaarduitvoer in combinatie met tijdmeting en logopslag:

```ini
[defaults]
inventory = inventory.ini
stdout_callback = ansible.builtin.default
callbacks_enabled = ansible.posix.profile_tasks, ansible.posix.timer
log_path = ./logs/ansible-runs.log

[callback_default]
result_format = yaml
pretty_results = true

[callback_profile_tasks]
task_output_limit = 15
sort_order = descending
```

Maak de logmap aan en draai een playbook met de geconfigureerde callbacks:

```bash safe
mkdir -p logs
ansible-playbook patch-linux.yml --check
```

Wil je voor een CI/CD-pipeline of auditscript eenmalig pure JSON-uitvoer genereren zonder `ansible.cfg` te wijzigen, overschrijf de stdout-callback dan via omgevingsvariabelen en verwerk het resultaat met `jq`:

```bash safe
ANSIBLE_STDOUT_CALLBACK=ansible.builtin.json \
ANSIBLE_CALLBACKS_ENABLED="" \
ansible-playbook -i inventory.ini patch-linux.yml --check > logs/run-report.json

jq '.stats' logs/run-report.json
```

## Voorbeeld

```text output
Tuesday 09 December 2026  21:42:18 +0100 (0:00:08.412)       0:00:19.834 ******
===============================================================================
Pakketcache bijwerken en updates installeren (Debian/Ubuntu) ----------- 8.41s
Gathering Facts -------------------------------------------------------- 3.12s
Controleren of herstart vereist is (Debian/Ubuntu) --------------------- 0.64s
Playbook run took 0 days, 0 hours, 0 minutes, 19 seconds
```

Voorbeelduitvoer van `jq '.stats' logs/run-report.json`:

```text output
{
  "web01.intern": {
    "changed": 1,
    "failures": 0,
    "ignored": 0,
    "ok": 4,
    "rescued": 0,
    "skipped": 3,
    "unreachable": 0
  }
}
```

## Veelvoorkomende fouten

- **Ongeldige JSON door extra aggregate callbacks**: Wanneer `ANSIBLE_STDOUT_CALLBACK=ansible.builtin.json` actief is terwijl `profile_tasks` of `timer` ook aanstaan, schrijven die extra tekst buiten het JSON-object waardoor `jq` faalt. Zet `ANSIBLE_CALLBACKS_ENABLED=""` bij JSON-export.
- **Verouderde optie `callback_whitelist` in `ansible.cfg`**: In moderne Ansible-versies (ansible-core 2.11+) is `callback_whitelist` vervangen door `callbacks_enabled`. Gebruik altijd `callbacks_enabled` met FQCN's.
- **Niet-bestaande map bij `log_path`**: Als de bovenliggende map van `log_path` niet bestaat of niet schrijfbaar is, geeft Ansible een waarschuwing en wordt er geen log opgeslagen. Maak de map vooraf aan.
- **Vergeten dat `community.general.yaml` is vervangen**: In nieuwere versies van `ansible-core` (2.13+) gebruik je `stdout_callback = ansible.builtin.default` met `result_format = yaml` onder `[callback_default]` in plaats van de uitgefaseerde `community.general.yaml` callback.

## Controle achteraf

Controleer welke callback plugins actief zijn in je huidige Ansible-configuratie en verifieer of het JSON-rapport geldig is:

```bash safe
ansible-config dump --only-changed | grep -iE "callback|log_path"
jq empty logs/run-report.json && echo "Geldige JSON-uitvoer"
```
