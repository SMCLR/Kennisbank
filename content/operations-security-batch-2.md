---
id: entra-enterprise-app-permissies-beoordelen
title: Microsoft Entra-toestemmingen van enterprise-apps beoordelen en intrekken
category: security
subcategory: Identiteit en toegang
description: Beoordeel organisatiebrede en gebruikersgebonden toestemmingen van enterprise-apps en beperk toegang gecontroleerd wanneer rechten niet nodig of verdacht zijn.
kind: procedure
platform: Microsoft Entra ID
difficulty: gevorderd
tech: [Microsoft Entra ID, Enterprise applications, OAuth, Microsoft Graph]
tags: [enterprise application, OAuth, app consent, admin consent, permissions, service principal, application security]
related: [entra-conditional-access-concept, entra-emergency-access-accounts, gecompromitteerd-account-afhandelen, mfa-authenticatie, entra-id-gebruikers-groepen-graph]
status: official
source: Microsoft Learn - Review permissions granted to enterprise applications | https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-application-permissions | official | 2026-12-01
---
## Doel

Enterprise-apps kunnen toestemming hebben om namens een gebruiker of organisatie gegevens te benaderen. Beoordeel deze toestemmingen bij een periodieke toegangsreview, na een verdachte aanmelding of wanneer een app meer rechten lijkt te hebben dan haar functie nodig heeft.

Dit artikel beschrijft de beoordelingsroute in Microsoft Entra ID. Een toestemming intrekken kan de toepassing of gebruikersworkflow onderbreken. Verzamel daarom eerst de gegevens van de app en betrek de eigenaar voordat je een niet-urgente wijziging uitvoert.

## Beoordeling in het Entra-beheercentrum

1. Meld je aan met een rol die de app-toestemmingen mag beoordelen; Microsoft noemt onder meer Cloud Application Administrator.
2. Open **Entra ID > Enterprise apps > All applications** en selecteer de bedoelde app.
3. Open **Permissions**. Bekijk zowel **Admin consent** voor organisatiebrede toestemming als **User consent** voor toestemming van gebruikers of groepen.
4. Noteer de app-ID/service principal, uitgever, eigenaar, aanmelddetails, gevraagde en verleende rechten, wie de toestemming gaf en wanneer dit gebeurde.
5. Beoordeel of iedere toestemming bij het zakelijke doel past. Let op brede gegevensrechten, onbekende uitgevers, ontbrekende eigenaar, onverwachte credentials of een app die niemand kan verklaren.
6. Valideer de bevinding met de service-eigenaar en registreer wat is goedgekeurd, ingetrokken of verder onderzocht.

Microsoft documenteert dat organisatiebrede admin-toestemmingen via het beheercentrum kunnen worden ingetrokken. Gebruikersgebonden toestemmingen zijn daar niet op dezelfde manier intrekbaar; gebruik voor die gevallen de door Microsoft gedocumenteerde Microsoft Graph- of PowerShell-procedure en vereiste rechten.

## Bij een verdachte app

1. Open een beveiligingsincident en bewaar de app-identiteit, verleende toestemmingen, aanmeldingen en relevante tijdstippen zonder geheimen in het ticket te plakken.
2. Bepaal welke gebruiker, groep of organisatie toegang heeft gegeven en welke gegevens of diensten die toestemming raakt.
3. Stem de indamming af met de incidentverantwoordelijke en de service-eigenaar. Trek alleen de bedoelde grant in of blokkeer de app volgens de incidentprocedure.
4. Controleer na intrekking of tokens, assignments of andere toegangsmechanismen nog actief zijn. Het verwijderen van één toestemming hoeft andere toegangspaden niet automatisch te verwijderen.
5. Controleer of gebruikers opnieuw toestemming kunnen geven. Microsoft waarschuwt dat intrekken van een bestaande grant op zichzelf niet voorkomt dat gebruikers later opnieuw toestemming geven; stem het consentbeleid daarom af op de gewenste werkwijze.
6. Test de betrokken bedrijfsfunctie met de eigenaar en documenteer impact, herstelroute en resterende toestemming.

> [!WAARSCHUWING] Een ongerichte “revoke all”-actie kan productie-integraties uitschakelen. Identificeer eerst de juiste service principal en het type grant; laat Graph-wijzigingen door een bevoegde beheerder uitvoeren en review de exacte object-ID's.

## Veelvoorkomende fouten

- Alleen de naam van de app controleren. Namen zijn niet uniek; valideer de service principal en app-ID.
- Alleen admin consent bekijken en user consent overslaan.
- Een grant intrekken zonder eigenaar, afhankelijkheden of herstelroute te controleren.
- Aannemen dat intrekken voorkomt dat een gebruiker opnieuw toestemming geeft.
- Alleen naar de gebruikersaanmelding kijken en app-only/service-principal-toegang missen.

## Controle achteraf

De beoordeelde app en toestemming zijn vastgelegd, niet-benodigde toegang is via de juiste route ingetrokken, de resterende toegangsmechanismen zijn gecontroleerd en de app-eigenaar heeft de functionele impact bevestigd.

---
id: microsoft-defender-asr-regels-uitrol
title: Microsoft Defender ASR-regels gecontroleerd uitrollen
category: security
subcategory: Endpointbeveiliging
description: Rol Attack Surface Reduction-regels gefaseerd uit met beleid, auditgegevens en beperkte uitzonderingen voordat je blokkering afdwingt.
kind: procedure
platform: Windows met Microsoft Defender Antivirus
difficulty: gevorderd
tech: [Microsoft Defender, Attack Surface Reduction, Intune, Group Policy]
tags: [ASR, Attack Surface Reduction, Defender, audit mode, block mode, endpoint security, exclusions]
related: [cis-benchmarks-security-baselines, hardening-checklist-windows-linux, edr-xdr-antivirus-detectie, windows-defender-mpcomputerstatus, entra-conditional-access-concept]
status: official
source: Microsoft Learn - Configure ASR rules and exclusions | https://learn.microsoft.com/en-us/defender-endpoint/attack-surface-reduction-rules-configure | official | 2026-12-01
---
## Doel

Attack Surface Reduction (ASR)-regels kunnen risicovolle processen of handelingen op Windows-endpoints blokkeren. Een verkeerde uitrol kan ook legitieme beheertools, applicaties of documentprocessen verstoren. Behandel regels daarom als een beheerde beveiligingswijziging met eigenaar, pilot, meetperiode en terugvalplan.

De beschikbare regels en beheermogelijkheden hangen af van de gebruikte Windows-, Defender- en beheerconfiguratie. Controleer de huidige Microsoft-documentatie en licentievoorwaarden voor de doelomgeving; gebruik lokale instellingen niet als de centrale endpointbeheerder het beleid beheert.

## Gefaseerde uitrol

1. **Inventariseer beheer en scope.** Bepaal of Intune, Microsoft Defender for Endpoint, Configuration Manager, Group Policy of een andere centrale oplossing de apparaten beheert. Microsoft waarschuwt dat centraal beleid conflicterende lokale instellingen kan overschrijven.
2. **Selecteer regels met een eigenaar.** Leg per regel vast welk risico die beperkt, welke apparaten geraakt worden en wie meldingen en uitzonderingen beoordeelt.
3. **Begin met een representatieve pilot.** Gebruik test- en pilotapparaten met de applicaties en beheerprocessen die later in scope komen.
4. **Gebruik Audit voor regels die eerst gemeten moeten worden.** Verzamel ASR-gebeurtenissen en controleer of geblokkeerde handelingen legitiem zijn. Microsoft documenteert dat sommige regels als standaardbescherming kunnen worden ingeschakeld, maar adviseert overige regels eerst in Audit te testen. Volg de actuele Microsoft-richtlijn per regel.
5. **Beoordeel uitzonderingen beperkt.** Voeg alleen een uitzondering toe als een concrete, goedgekeurde applicatie of workflow die nodig heeft. Noteer eigenaar, reden, scope, vervaldatum en reviewdatum. Vermijd brede paden of algemene uitzonderingen.
6. **Schakel gefaseerd naar Warn of Block.** Gebruik een apparaatgroep of pilot-ring; controleer na elke stap incidentmeldingen, supporttickets en bedrijfsfuncties.
7. **Beheer terugval via dezelfde bron.** Als een regel een noodzakelijke workflow breekt, wijzig centraal het bedoelde beleid of de specifieke uitzondering. Noteer tijdelijke terugval en datum waarop die wordt herbeoordeeld.

## Diagnose bij onverwachte blokkering

- Noteer apparaat, gebruiker, tijd, proces en de betrokken ASR-regel/GUID uit het Defender- of endpointbeheerlog.
- Controleer of het apparaat het verwachte beleid heeft ontvangen en welke bron (Intune, Defender, GPO of lokaal beleid) de effectieve instelling bepaalt.
- Bevestig met applicatie-eigenaar dat het proces legitiem is; maak niet automatisch een uitzondering op basis van alleen de bestandsnaam.
- Test de aangepaste scope op de pilot voordat je de uitzondering breder uitrolt.

> [!WAARSCHUWING] Zet ASR-regels niet breed uit om één supportmelding op te lossen. Een uitzondering verlaagt bescherming voor ieder apparaat waarop die van toepassing is.

## Veelvoorkomende fouten

- Een lokale instelling wijzigen terwijl een centraal beleid de regel overschrijft.
- Auditmeldingen verzamelen zonder eigenaar of einddatum voor de meetfase.
- Een uitzondering toevoegen voordat de oorzaak en legitimiteit van de activiteit zijn gecontroleerd.
- Een regel in Block uitrollen zonder pilot of service-eigenaar.

## Controle achteraf

De effectieve beleidsbron is bekend, de pilot laat geen onopgeloste bedrijfsblokkades zien, uitzonderingen zijn beperkt en hebben een eigenaar, en de centrale beheerconsole toont de verwachte status op de doelapparaten.

---
id: ansible-vault-geheimen-beheren
title: Geheimen versleutelen en gebruiken met Ansible Vault
category: automatisering
subcategory: Ansible
description: Bewaar gevoelige variabelen versleuteld in Ansible-projecten en geef de Vault-wachtzin veilig door bij beheer- en CI-runs.
kind: procedure
platform: Ansible Core
difficulty: gemiddeld
tech: [Ansible, Ansible Vault, YAML]
tags: [Ansible, Vault, secrets, geheimen, vault-id, wachtwoord, credentials, encryptie]
related: [ansible-concept-playbook, powershell-secrets-credentials, ci-cd-github-actions-basis, git-basis-versiebeheer-scripts, terraform-iac-concept-basis]
status: official
source: Ansible Community Documentation - Encrypting content with Ansible Vault | https://docs.ansible.com/projects/ansible/latest/vault_guide/vault_encrypting_content.html | official | 2026-12-01
source: Ansible Community Documentation - Using encrypted variables and files | https://docs.ansible.com/projects/ansible/latest/vault_guide/vault_using_encrypted_content.html | official | 2026-12-01
---
## Doel

Ansible Vault versleutelt variabelen of hele bestanden zodat gevoelige waarden niet als leesbare tekst in de repository staan. Het Vault-wachtwoord blijft zelf een geheim en moet buiten de versleutelde repository veilig worden beheerd.

Vault beschermt de opgeslagen inhoud; tijdens een playbook-run moet Ansible de data kunnen ontsleutelen. Zorg dus dat de wachtzin alleen beschikbaar is voor de bevoegde run en dat de ontsleutelde waarden niet in logs, tickets of gewone output terechtkomen.

## Versleuteld bestand aanmaken

Gebruik per omgeving een Vault-ID en laat Ansible interactief om de wachtzin vragen. Zo staat die niet als letterlijke waarde in het shellcommando.

```bash change
ansible-vault create --vault-id prod@prompt group_vars/prod/vault.yml
```

Voeg in de editor YAML-variabelen toe die door de playbooks nodig zijn, sla op en sluit af. Ansible schrijft het bestand versleuteld weg. Gebruik bijvoorbeeld variabelenamen die duidelijk maken wat het doel is, maar zet geen echte secret in een onversleuteld voorbeeldbestand.

Bewerk een bestaand versleuteld bestand:

```bash change
ansible-vault edit --vault-id prod@prompt group_vars/prod/vault.yml
```

## Vault gebruiken bij een playbook-run

```bash change admin
ansible-playbook --vault-id prod@prompt site.yml
```

Een playbook-run kan systemen wijzigen. Controleer inventory, tags, doelhosts en plan vóór uitvoering. Gebruik aparte Vault-ID's voor omgevingen als de organisatie die scheiding toepast; Ansible kan meerdere `--vault-id`-opties gebruiken wanneer een run bestanden met verschillende Vault-ID-labels nodig heeft.

## Beheer en overdracht

1. Houd Vault-bestanden versleuteld in Git; commit nooit het wachtwoordbestand of een onversleutelde kopie.
2. Beperk wie de Vault-wachtzin mag ophalen en wie een playbook met die identiteit mag uitvoeren.
3. Gebruik in CI een beveiligde secret store of de door de organisatie goedgekeurde Ansible-controllerintegratie. Print de wachtzin niet naar output.
4. Bewaar voldoende herstel- en overdrachtsinformatie zodat een bevoegde collega de Vault kan openen als een beheerder vertrekt.
5. Roteer de Vault-wachtzin met `ansible-vault rekey` volgens de actuele documentatie en werk de veilige password source gecoördineerd bij.
6. Als een wachtzin is blootgesteld, behandel dat als incident: roteer de wachtzin en beoordeel welke geheimen mogelijk zijn ontsleuteld. Alleen de versleutelde bestanden aanpassen herstelt geen blootgestelde plaintext-waarden.

> [!WAARSCHUWING] Vault-encryptie voorkomt niet dat een playbook geheimen tijdens uitvoering op een doelhost of in debug-output blootlegt. Beperk `no_log`-gevoelige output waar passend en controleer de opslag van gegenereerde configuratie op de doelhost.

## Veelvoorkomende fouten

- Een Vault-wachtzin in een script, repository of commandoregel opslaan.
- Een verkeerd Vault-ID of wachtwoordbestand meegeven en daardoor de juiste decryptiebron missen.
- Aannemen dat alleen het bestand met geheimen versleuteld moet zijn; controleer ook templates, logs, build-artifacts en doelhostbestanden.
- Een wachtzin roteren zonder de CI- of beheerprocedure bij te werken.

## Controle achteraf

Vault-bestanden bevatten versleutelde inhoud, de wachtzin wordt via een goedgekeurde aparte opslag opgehaald, een gecontroleerde run kan de variabelen laden en logs of doelhosts tonen geen onbedoelde geheimen.

---
id: powershell-shouldprocess-wijzigingen-veilig-uitvoeren
title: PowerShell-mutaties veilig maken met ShouldProcess en WhatIf
category: automatisering
subcategory: PowerShell
description: Bouw beheerfuncties zo dat -WhatIf de geplande wijziging toont en -Confirm de uitvoering kan laten bevestigen.
kind: procedure
platform: PowerShell
difficulty: gemiddeld
tech: [PowerShell, ShouldProcess, WhatIf]
tags: [PowerShell, WhatIf, Confirm, ShouldProcess, SupportsShouldProcess, veilige wijziging, beheerscript]
related: [powershell-basis, powershell-gebruikers-uit-csv, powershell-foutafhandeling-try-catch, powershell-pester-beheerscripts-testen, exitcodes-foutafhandeling]
status: official
source: Microsoft Learn - about_Functions_CmdletBindingAttribute | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_functions_cmdletbindingattribute?view=powershell-7.5 | official | 2026-12-01
source: PSScriptAnalyzer - ShouldProcess rule | https://learn.microsoft.com/en-us/powershell/utility-modules/psscriptanalyzer/rules/shouldprocess | official | 2026-12-01
---
## Doel

Een beheerfunctie die bestanden, accounts, instellingen of services wijzigt, moet een veilige proefrun ondersteunen. Met `SupportsShouldProcess` en `$PSCmdlet.ShouldProcess()` kan PowerShell `-WhatIf` en `-Confirm` aanbieden. De wijzigingsactie moet binnen de `ShouldProcess`-controle staan; anders kan de proefrun alsnog iets aanpassen.

## Voorbeeldfunctie

De functie hieronder schrijft tekst naar een bestand. Dit is een voorbeeld van het patroon, geen generieke vervanging voor validatie van rechten, paden of doelomgeving.

```powershell change
function Set-ReportLabel {
    [CmdletBinding(SupportsShouldProcess = $true)]
    param(
        [Parameter(Mandatory)]
        [ValidateNotNullOrEmpty()]
        [string] $Path,

        [Parameter(Mandatory)]
        [ValidateNotNullOrEmpty()]
        [string] $Label
    )

    if ($PSCmdlet.ShouldProcess($Path, "Label instellen op '$Label'")) {
        Set-Content -LiteralPath $Path -Value $Label
    }
}
```

Voer eerst een proefrun uit:

```powershell safe
Set-ReportLabel -Path '.\rapport.txt' -Label 'Gecontroleerd' -WhatIf
```

Als de doelactie en het bericht kloppen, voer je de wijziging uit volgens het wijzigingsproces:

```powershell change
Set-ReportLabel -Path '.\rapport.txt' -Label 'Gecontroleerd' -Confirm
```

## Ontwerprichtlijnen

- Plaats iedere muterende opdracht binnen de `if ($PSCmdlet.ShouldProcess(...))`-tak.
- Verzamel en valideer invoer vóór de wijziging; toon met `-WhatIf` welk doel en welke actie worden overwogen.
- Gebruik `-LiteralPath` wanneer een pad als exacte waarde behandeld moet worden en geen wildcardexpansie mag krijgen.
- Controleer alle doelen in bulkacties vóór uitvoering. Een WhatIf-uitvoer vervangt geen review van inventory, CSV of selectie.
- Laat fouten van de onderliggende wijzigingsopdracht zichtbaar worden; verberg ze niet om een groene proefrun te suggereren.
- Controleer dat elke `SupportsShouldProcess`-declaratie daadwerkelijk gekoppeld is aan `ShouldProcess`; PSScriptAnalyzer heeft hiervoor een regel.

## Veelvoorkomende fouten

- `SupportsShouldProcess` toevoegen maar de wijziging buiten de `ShouldProcess`-tak laten staan.
- Alleen het eerste commando beveiligen terwijl een volgende stap nog steeds bestanden of accounts wijzigt.
- `-WhatIf` zien als validatie van alle invoer of als bewijs dat een productieactie veilig is.
- De wijzigingsactie vervangen door een tekstmelding zodat het lijkt alsof de functie een wijziging uitvoert.

## Controle achteraf

De proefrun meldt het bedoelde doel, voert geen muterende stap uit, `-Confirm` vraagt bevestiging en de normale run wijzigt alleen de gevalideerde doelen.

---
id: linux-smartctl-schijfgezondheid-diagnose
title: Schijfgezondheid controleren met smartctl
category: linux
subcategory: Opslag en hardware
description: Controleer SMART-status en diagnostische gegevens van een Linux-schijf en bepaal wanneer je data veiligstelt of de hardwarebeheerder inschakelt.
kind: troubleshooting
platform: Linux met smartmontools
difficulty: gemiddeld
tech: [Linux, smartmontools, SMART, SATA, SAS, NVMe]
tags: [smartctl, SMART, schijf, disk health, SSD, HDD, NVMe, storage, hardwarefout]
related: [linux-schijfbeheer-lsblk-df-du, linux-diagnosepad-disk-full, linux-mdadm-software-raid, linux-lvm-basis-oefenen, backup-herstelprocedure]
status: general
source: Debian Manpages - smartctl(8) | https://manpages.debian.org/bookworm/smartmontools/smartctl.8.en.html | official | 2026-12-01
---
## Doel

`smartctl` leest SMART- en gezondheidsinformatie van ondersteunde ATA/SATA-, SCSI/SAS- en NVMe-opslagapparaten. Gebruik de uitkomst als één signaal in de diagnose; SMART-resultaten zijn geen vervanging voor back-ups, arraymonitoring of leveranciersdiagnostiek.

Device-namen en ondersteunde velden zijn afhankelijk van protocol, controller, USB-bridge en distributie. De voorbeelden hieronder gebruiken een SATA/SAS-pad als illustratie; vervang dit pas nadat het exacte apparaat is vastgesteld.

## Apparaat identificeren

Controleer eerst welk Linux-device hoort bij de fysieke schijf en welke controller of RAID-laag ertussen zit. Gebruik de bestaande inventarisatie van `lsblk` en storagebeheer; gok niet op `/dev/sdX`-volgorde.

## Alleen-lezen status uitlezen

```bash safe admin
sudo smartctl --health /dev/sdX
sudo smartctl --all /dev/sdX
```

`--health` toont de door het apparaat gerapporteerde gezondheidstoestand. `--all` geeft aanvullende informatie, logs en, afhankelijk van het apparaat, attributen of waarschuwingen. Sommige controllers vereisen een productspecifieke device-optie (`-d`); gebruik die alleen volgens de documentatie van de controller en de lokale smartmontools-handleiding.

## Diagnosepad

1. **Status meldt failing of critical warning.** Stel eerst belangrijke gegevens veilig en controleer back-upstatus. Escaleer naar storage- of hardwarebeheer; wacht niet op een definitieve uitval.
2. **SMART-gegevens zijn niet beschikbaar.** Controleer of het device-path en protocol correct zijn en of een RAID-controller of USB-bridge SMART-doorvoer ondersteunt.
3. **Status is goed maar er zijn I/O-fouten.** Een “passed” status garandeert geen probleemloze schijf. Controleer kernelmeldingen, RAID-controllerstatus, kabels/backplane en de volledige SMART-/device-log.
4. **Er is een array of SAN.** Controleer ook de array, controller en beheerconsole. De individuele schijf kan via een andere device-interface zichtbaar zijn of gegevens kunnen door de controller worden vertaald.
5. **Bepaal vervolgstap en vervanging.** Volg de leveranciersprocedure voor identificatie, rebuild en vervanging. Vervang niet blind een schijf in een draaiende RAID-array zonder de juiste slot- en serienummercontrole.

Een SMART self-test kan extra schijfbelasting geven en duurt afhankelijk van apparaat en testtype. Plan die alleen wanneer de storage-eigenaar dit toestaat en de data beschermd is.

> [!WAARSCHUWING] Een gezonde SMART-uitkomst bewijst niet dat de schijf geen storing heeft; een failing status is wel reden om gegevens veilig te stellen en de storagebeheerder in te schakelen.

## Veelvoorkomende fouten

- Het verkeerde `/dev/sdX`-apparaat controleren of vervangen.
- SMART-attributen over verschillende fabrikanten als identieke absolute waarden interpreteren.
- Een passing status gebruiken als vervanging voor back-upcontrole of controllerstatus.
- Een lange of korte self-test starten tijdens zware productiebelasting zonder planning.

## Controle achteraf

Het device is gekoppeld aan serienummer/slot, de SMART-uitkomst en kernelmeldingen zijn vastgelegd, back-ups zijn gecontroleerd en eventuele vervanging is via de storageprocedure gevolgd.

---
id: linux-open-file-limieten-troubleshooting
title: Linux-proceslimieten voor open bestanden troubleshooten
category: linux
subcategory: Processen en prestaties
description: Diagnoseer fouten door uitgeputte file descriptors en bepaal of de limiet van één proces of het systeem als geheel bereikt is.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, procfs, systemd, file descriptors]
tags: [file descriptor, file descriptors, EMFILE, ENFILE, ulimit, LimitNOFILE, procfs, systeemlimiet]
related: [linux-processen-ps-top-kill, linux-diagnosepad-service-start-niet, linux-systemd-unit-aanmaken, linux-systemctl-journalctl, linux-troubleshooting-logs]
status: general
source: Linux man-pages - open(2) | https://man7.org/linux/man-pages/man2/open.2.html | official | 2026-12-01
source: Linux man-pages - proc_pid_limits(5) | https://man7.org/linux/man-pages/man5/proc_pid_limits.5.html | official | 2026-12-01
source: systemd.exec | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | official | 2026-12-01
---
## Doel

Linux-processen gebruiken file descriptors om open bestanden, sockets en andere resources te benaderen. Een applicatie kan falen wanneer één proces zijn open-bestandenlimiet bereikt. Een systeemwijde uitputting is een andere oorzaak en vraagt om een andere diagnose.

## Symptomen en grenzen onderscheiden

- `Too many open files` of een fout bij het openen van een socket kan wijzen op een per-proceslimiet of een descriptorlek.
- De proceslimieten staan voor een draaiend proces in `/proc/<pid>/limits`.
- De fout `EMFILE` hoort bij het bereiken van de limiet voor open descriptors per proces; `ENFILE` wijst op uitputting van de systeemwijde file table. Controleer de exacte fout uit applicatielogs voordat je een limiet wijzigt.

## Per-procesdiagnose

Vervang `PID` door het proces-ID van de getroffen service:

```bash safe admin
PID=1234
grep 'Max open files' "/proc/$PID/limits"
find "/proc/$PID/fd" -maxdepth 1 -type l | wc -l
```

Bij een systemd-service kun je ook de ingestelde limiet opvragen:

```bash safe
systemctl show voorbeeld.service -p LimitNOFILE
```

Vergelijk het aantal open descriptors met de soft- en hardlimieten in `/proc/$PID/limits`. Een hoge telling op zichzelf bewijst geen lek; vergelijk meetmomenten en controleer of de telling blijft groeien en welke soorten descriptors openstaan.

## Systeemwijde diagnose

```bash safe
cat /proc/sys/fs/file-nr
cat /proc/sys/fs/file-max
```

Vergelijk waarden over tijd en met foutmeldingen en workloads. Pas de systeemwijde limiet niet aan voordat je hebt aangetoond dat de globale file table de beperkende factor is.

## Oorzaak en herstel bepalen

1. Bepaal welke service en procesinstantie de fout geeft; noteer PID, starttijd en limieten.
2. Controleer of open descriptors blijven oplopen bij een stabiele workload en of veel identieke sockets of bestanden open blijven.
3. Laat de applicatie-eigenaar beoordelen of de applicatie descriptors lekt of een legitiem hogere gelijktijdigheid nodig heeft.
4. Als alleen een systemd-service een hogere limiet nodig heeft, wijzig dan de unit/drop-in volgens de lokale systemd-beheerprocedure. Kies de waarde op basis van gemeten piek, applicatie-eis en servercapaciteit.
5. Herstart alleen binnen het goedgekeurde venster en controleer daarna de effectieve `LimitNOFILE`, descriptortrend en foutmeldingen.
6. Als de systeembrede limiet werkelijk wordt bereikt, escaleer naar Linux-beheer en beoordeel alle processen en workload voordat globale kernelinstellingen worden aangepast.

> [!LET OP] `ulimit -n` in je interactieve shell toont niet automatisch de limiet van een bestaande systemd-service. Meet de limiet van de daadwerkelijke PID.

## Veelvoorkomende fouten

- Een limiet verhogen terwijl de applicatie een descriptorlek heeft; dit stelt de fout alleen uit.
- Een shell-limiet wijzigen en aannemen dat een al draaiende service die waarde gebruikt.
- Per-proces- en systeemwijde uitputting door elkaar halen.
- Een hoge descriptorcount interpreteren zonder te weten welke resources openstaan.

## Controle achteraf

De fout is aan de juiste limiet gekoppeld, de descriptortrend is stabiel of de oorzaak is toegewezen, de effectieve serviceconfiguratie is gecontroleerd en de storing is na de wijziging niet teruggekeerd.

---
id: postgresql-blokkerende-sessies-diagnose
title: PostgreSQL-blokkerende sessies vinden en veilig beoordelen
category: applicaties-databases
subcategory: PostgreSQL
description: Vind sessies die op een PostgreSQL-lock wachten, identificeer de blokkerende sessie en bepaal zorgvuldig of wachten, applicatieherstel of escalatie nodig is.
kind: troubleshooting
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, SQL, locks, pg_stat_activity]
tags: [PostgreSQL, lock, blocking, blokkering, pg_stat_activity, pg_locks, pg_blocking_pids, idle in transaction]
related: [postgresql-psql-basis, postgresql-rollen-rechten-pg-hba, sql-transacties-indexen, sql-explain-query-performance, database-schemawijzigingen-procedure]
status: official
source: PostgreSQL Documentation - The Cumulative Statistics System | https://www.postgresql.org/docs/current/monitoring-stats.html | official | 2026-12-01
source: PostgreSQL Documentation - System Information Functions and Operators | https://www.postgresql.org/docs/current/functions-info.html | official | 2026-12-01
---
## Doel

Een transactie die een lock vasthoudt kan andere sessies laten wachten. `pg_stat_activity` toont activiteit per backend; `pg_blocking_pids()` identificeert de sessies die een opgegeven backend blokkeren. Een lange query is niet automatisch een blokkade: kijk naar wachtstatus en blokkerende PID's.

## Wachtende sessies bekijken

```sql safe
SELECT pid, usename, application_name, state,
       wait_event_type, wait_event, query_start, xact_start, query
FROM pg_stat_activity
WHERE wait_event_type = 'Lock'
ORDER BY query_start;
```

Deze query toont sessies die op een lock-event wachten. Querytekst en zichtbaarheid kunnen afhangen van gebruikersrechten en de serverconfiguratie.

## Blokkerende PID's identificeren

Vervang `12345` door een PID uit de wachtende sessie:

```sql safe
SELECT pid, usename, application_name, state,
       xact_start, query_start, query
FROM pg_stat_activity
WHERE pid = ANY (pg_blocking_pids(12345));
```

Bekijk daarna de context van zowel de wachtende als de blokkerende sessie: database, gebruiker, applicatie, transactiestart, querystart en of een transactie `idle in transaction` staat. Een `idle in transaction`-sessie kan locks vasthouden terwijl de applicatie geen query uitvoert.

## Diagnose- en beslispad

1. **Bevestig de impact.** Noteer welke applicatie, query en gebruikers geraakt zijn en hoe lang de wait duurt.
2. **Vind de PID's.** Gebruik de wachtende PID en `pg_blocking_pids()`; controleer dat de uitkomst bij dezelfde database en incidenttijd hoort.
3. **Beoordeel de blokkerende transactie.** Controleer transactie- en querystarttijd, applicatie-eigenaar en of de transactie actief of idle is.
4. **Neem contact op met de eigenaar.** Soms voltooit de transactie normaal; soms moet de applicatie-eigenaar een vastgelopen transactie gecontroleerd laten beëindigen.
5. **Escalatie vóór beëindigen.** Het beëindigen van een backend kan een transactie terugrollen en impact hebben op een applicatie. Gebruik geen cancel- of terminate-functie zonder de exacte PID, eigenaar, effect en goedkeuring te bevestigen.
6. **Controleer na herstel.** Herhaal de wachtende-sessiequery, controleer applicatiefouten en registreer de transactie of applicatiecode die de blokkade veroorzaakte.

> [!WAARSCHUWING] Beëindig nooit een sessie op basis van alleen een oude PID of querytekst. PID's kunnen veranderen en een backend kan eigenaar zijn van een belangrijke transactie.

## Veelvoorkomende fouten

- Een lange query verwarren met een lock-wait.
- Alleen de wachtende sessie onderzoeken en de blokkerende backend missen.
- Een blokkerende sessie beëindigen zonder eigenaar of herstelimpact te controleren.
- Herhaaldelijk `pg_blocking_pids()` pollen met hoge frequentie; de functie heeft kortstondig toegang tot gedeelde lockstatus nodig.

## Controle achteraf

De blokkade is verdwenen, de betrokken applicatie verwerkt nieuwe transacties, de oorzaak en goedgekeurde actie zijn geregistreerd en terugkerende lange transacties zijn aan een eigenaar toegewezen.

---
id: sql-server-transactielog-backup-pitr
title: SQL Server-transactielogback-ups en point-in-time-herstel
category: applicaties-databases
subcategory: SQL Server
description: Plan transactielogback-ups in Full recovery en herstel een database met een complete logketen tot een gecontroleerd tijdstip.
kind: procedure
platform: Microsoft SQL Server
difficulty: gevorderd
tech: [SQL Server, T-SQL, transaction log, backup, restore]
tags: [SQL Server, transaction log, BACKUP LOG, RESTORE LOG, Full recovery, point-in-time recovery, PITR, RPO]
related: [sql-backup-restore, backup-herstelprocedure, backup-testen-hersteltest-draaiboek, database-replicatie-ha-concept, sql-server-dbcc-checkdb-integriteitscontrole]
status: official
source: Microsoft Learn - Recovery models (SQL Server) | https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/recovery-models-sql-server?view=sql-server-ver17 | official | 2026-12-01
source: Microsoft Learn - Transaction log backups (SQL Server) | https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/transaction-log-backups-sql-server?view=sql-server-ver17 | official | 2026-12-01
source: Microsoft Learn - Restore a SQL Server Database to a Point in Time | https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/restore-a-sql-server-database-to-a-point-in-time-full-recovery-model?view=sql-server-ver17 | official | 2026-12-01
---
## Doel

Een SQL Server-volledige back-up maakt op zichzelf geen point-in-time-herstel mogelijk tussen twee volledige back-ups. In het Full recovery model onderhoud je daarom een doorlopende reeks transactielogback-ups. De restorevolgorde moet compleet zijn vanaf een passende data-back-up tot en met het logbestand dat het gewenste tijdstip bevat.

## Recovery model en planning

- **Simple:** ondersteunt geen transactielogback-ups en geen point-in-time-restore.
- **Full:** vereist transactielogback-ups om de logketen en herstelmogelijkheid te onderhouden.
- **Bulk-logged:** ondersteunt logback-ups, maar bepaalde bulk-gelogde wijzigingen kunnen point-in-time-herstel beperken.

Controleer eerst de huidige instelling:

```sql safe
SELECT name, recovery_model_desc
FROM sys.databases
WHERE name = N'ApplicatieDB';
```

Kies recovery model en interval op basis van RPO, opslag, workload en herstelontwerp. Als de database van Simple naar Full wordt gezet, maak dan een volledige of differentiële data-back-up voordat je op de logketen vertrouwt. Plan daarna regelmatige logback-ups; een te lange onderbreking vergroot de hoeveelheid werk die niet in een herstelketen zit en kan loggroei veroorzaken.

## Een logback-up maken

Gebruik een uniek doelbestand en een locatie die door het SQL Server-serviceaccount beschreven mag worden. `BACKUP LOG` schrijft een back-upbestand; het pad is op de SQL Server-host.

```sql change admin
BACKUP LOG [ApplicatieDB]
TO DISK = N'E:\SqlBackups\ApplicatieDB_20261201_1200.trn'
WITH CHECKSUM, STATS = 10;
```

Controleer jobstatus, SQL Server error log, bestandsgrootte en back-uphistorie. Bewaar data- en logback-ups samen volgens retentie- en offsitebeleid; bescherm ze als gevoelige data.

## Point-in-time-herstel voorbereiden

Herstel eerst naar een aparte herstelomgeving wanneer je productie wilt behouden. Identificeer een volledige back-up van vóór het doelmoment, eventuele differentiële back-up en alle daaropvolgende logback-ups. Controleer dat de bestanden compleet en leesbaar zijn. Gebruik bij een alternatieve databasenaam de juiste logische bestandsnamen en `WITH MOVE`-paden; zie ook het artikel over databaseback-up en restore.

## Herstelvolgorde

Onderstaand patroon herstelt dezelfde databasenaam in de gekozen herstelomgeving. Vervang back-uppaden en doelmoment door gecontroleerde waarden. Houd de database in `NORECOVERY` tot alle benodigde logback-ups zijn toegepast.

```sql danger admin
RESTORE DATABASE [ApplicatieDB]
FROM DISK = N'E:\SqlBackups\ApplicatieDB_full.bak'
WITH NORECOVERY;

RESTORE LOG [ApplicatieDB]
FROM DISK = N'E:\SqlBackups\ApplicatieDB_1200.trn'
WITH NORECOVERY, STOPAT = '2026-12-01T12:34:00';

RESTORE LOG [ApplicatieDB]
FROM DISK = N'E:\SqlBackups\ApplicatieDB_1300.trn'
WITH NORECOVERY, STOPAT = '2026-12-01T12:34:00';

RESTORE DATABASE [ApplicatieDB] WITH RECOVERY;
```

Herstel alle benodigde logbestanden in de volgorde waarin ze zijn gemaakt. Gebruik hetzelfde `STOPAT`-doelmoment in elke `RESTORE LOG`-stap en herstel alleen bestanden waarvan je de keten hebt geverifieerd. `WITH RECOVERY` brengt de database online en beëindigt de restorevolgorde; na die stap kun je niet verdergaan met extra logs zonder de restoreketen opnieuw te beginnen.

## Veelvoorkomende fouten

- **Logketen ontbreekt.** Een ontbrekende of onbruikbare logback-up kan herstel voorbij die breuk onmogelijk maken.
- **Herstelmodel is Simple.** Point-in-time-herstel met logback-ups is dan niet beschikbaar.
- **Logbestand blijft groeien.** Controleer of de verwachte logback-upjob werkelijk slaagt; een volledige back-up alleen vervangt geen logback-up in Full recovery.
- **Te vroeg `WITH RECOVERY` gebruiken.** De database komt online voordat de rest van de keten is toegepast.
- **Productie overschrijven tijdens een restoretest.** Gebruik een geïsoleerde herstelomgeving en verifieer naam en paden vóór uitvoering.

> [!GEVAAR] `RESTORE DATABASE` en `RESTORE LOG` veranderen de status en inhoud van de doel-database. Controleer server, database, bestanden, doelmoment en goedkeuring door een tweede beheerder voordat je de herstelreeks uitvoert.

## Controle achteraf

Bevestig dat de restore tot het bedoelde tijdstip is voltooid, de database online is, applicatiecontroles slagen en de gebruikte back-up- en logbestanden met tijdstempels in het herstelverslag staan.
