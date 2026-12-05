---
id: powershell-foutafhandeling-try-catch
title: PowerShell foutafhandeling met try, catch en finally
category: automatisering
subcategory: PowerShell
description: Fouten in PowerShell-scripts betrouwbaar afvangen met try, catch en finally, het verschil tussen terminating en non-terminating errors begrijpen, en foutinformatie veilig vastleggen.
kind: reference
platform: Windows 10/11, Windows Server, PowerShell 5.1 / 7+
difficulty: gemiddeld
tech: [PowerShell]
tags: [powershell, try catch, finally, foutafhandeling, error handling, ErrorAction, ErrorActionPreference, terminating error, non-terminating error, throw, Write-Error, $PSItem, $Error, Exception, script fouten, fouten afvangen]
wp: [B1-K2-W2, B1-K3-W1, P2-K1-W2]
related: [powershell-basis, exitcodes-foutafhandeling, powershell-logging-transcript-functies, powershell-service-controle, powershell-gebruikers-uit-csv]
status: official
errorcodes: []
source: Microsoft Learn - about_Try_Catch_Finally | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_try_catch_finally | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - about_CommonParameters | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_commonparameters | official | niet live gecontroleerd (2026-12)
---
## Doel

In een beheerscript gaat er vroeg of laat iets mis: een server is onbereikbaar, een bestand bestaat niet of je mist rechten. Zonder foutafhandeling loopt PowerShell vaak gewoon door met lege variabelen, wat tot vervolgfouten of beschadigde configuraties kan leiden. Met `try`, `catch` en `finally` vang je fouten gecontroleerd op, log je wat er misging en ruim je geopende verbindingen of tijdelijke bestanden netjes op.

## Terminating vs. non-terminating errors

Het belangrijkste concept bij foutafhandeling in PowerShell is het verschil tussen twee soorten fouten:

| Type fout | Gedrag standaard | Wordt gevangen door `catch`? | Voorbeeld |
| --- | --- | --- | --- |
| **Non-terminating error** | Toont rode foutmelding en gaat door met de volgende regel of het volgende object | **Nee**, tenzij je `-ErrorAction Stop` gebruikt | `Get-Item 'C:\bestaat-niet.txt'` |
| **Terminating error** | Stopt de uitvoering van de huidige opdracht of pipeline direct | **Ja** | Syntaxis- of .NET-fout, `throw`, of cmdlet met `-ErrorAction Stop` |

De meeste standaard cmdlets (`Get-Item`, `Get-Service`, `Get-ADUser`, `Remove-Item`) geven standaard een **non-terminating error**. Een `try/catch`-blok werkt daarom pas zoals verwacht als je `-ErrorAction Stop` meegeeft (of `$ErrorActionPreference = 'Stop'` instelt).

## Waarden van `-ErrorAction` en `$ErrorActionPreference`

| Waarde | Effect bij een non-terminating error |
| --- | --- |
| `Continue` | Standaard: toont de fout, zet hem in `$Error` en gaat door |
| `Stop` | Maakt er een terminating error van zodat `catch` hem afvangt |
| `SilentlyContinue` | Verbergt de foutmelding, zet hem wel in `$Error` en gaat door |
| `Ignore` | Verbergt de foutmelding en slaat hem niet op in `$Error` (alleen als parameter `-ErrorAction`, niet als voorkeursvariabele) |
| `Inquire` | Vraagt de gebruiker interactief wat er moet gebeuren |

> [!TIP] Geef bij voorkeur `-ErrorAction Stop` per kritieke opdracht mee in plaats van blindelings `$ErrorActionPreference = 'Stop'` boven aan het hele script te zetten. Zo voorkom je dat een onschuldige fout in een externe module onverwacht je hele script afbreekt.

## Basisstructuur van try, catch en finally

- **`try`**: de code die mogelijk een fout veroorzaakt.
- **`catch`**: wordt alleen uitgevoerd als er in `try` een terminating error optreedt. In `catch` bevat `$_` (of `$PSItem`) het foutrecord (`ErrorRecord`).
- **`finally`** (optioneel): wordt **altijd** uitgevoerd, of `try` nu slaagt of faalt. Ideaal voor `Stop-Transcript`, `Remove-PSSession` of het sluiten van bestanden.

```powershell safe
$pad = 'C:\Beheer\config.json'

try {
    $inhoud = Get-Content -Path $pad -Raw -ErrorAction Stop
    $config = $inhoud | ConvertFrom-Json -ErrorAction Stop
    Write-Output "Configuratie geladen voor omgeving: $($config.Omgeving)"
}
catch {
    Write-Warning "Kan configuratie niet laden ($pad): $($_.Exception.Message)"
}
finally {
    Write-Output 'Controle van configuratiebestand afgerond.'
}
```

## Nuttige eigenschappen van het foutobject (`$_`)

Binnen een `catch`-blok kun je gericht detailinformatie uitlezen voor je logbestand of melding:

```powershell safe
try {
    Get-Service -Name 'OnbekendeService' -ErrorAction Stop
}
catch {
    [PSCustomObject]@{
        Tijdstip   = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
        Melding    = $_.Exception.Message
        Type       = $_.Exception.GetType().FullName
        Regel      = $_.InvocationInfo.ScriptLineNumber
        FoutID     = $_.FullyQualifiedErrorId
    }
}
```

De laatst opgetreden fouten van de hele sessie blijven daarnaast bewaard in de automatische array `$Error`, waarbij `$Error[0]` altijd de meest recente fout is.

## Specifieke fouttypen vangen en zelf fouten gooien (`throw`)

Je kunt meerdere `catch`-blokken onder elkaar zetten om verschillende foutoorzaken apart te behandelen. Zet de meest specifieke exception altijd bovenaan en een algemeen `catch`-blok onderaan. Met `throw` genereer je zelf een terminating error wanneer een voorwaarde niet klopt.

```powershell change
$bron = 'C:\Beheer\export.csv'
$doel = 'D:\Archief\export.csv'

try {
    if (-not (Test-Path -Path 'D:\Archief')) {
        throw 'Doelmap D:\Archief bestaat niet. Maak de map eerst aan.'
    }
    Copy-Item -Path $bron -Destination $doel -ErrorAction Stop
    Write-Output 'Bestand succesvol gekopieerd.'
}
catch [System.IO.FileNotFoundException], [System.Management.Automation.ItemNotFoundException] {
    Write-Warning "Bronbestand ontbreekt: $bron"
}
catch [System.UnauthorizedAccessException] {
    Write-Warning "Geen schrijfrechten op $doel. Controleer de NTFS-rechten."
}
catch {
    Write-Warning "Onverwachte fout: $($_.Exception.Message)"
}
```

## Voorbeelduitvoer

Voorbeelduitvoer wanneer `C:\Beheer\config.json` ontbreekt in het eerste voorbeeld:

```text output
WARNING: Kan configuratie niet laden (C:\Beheer\config.json): Cannot find path 'C:\Beheer\config.json' because it does not exist.
Controle van configuratiebestand afgerond.
```

Voorbeelduitvoer van het uitlezen van de eigenschappen van `$_`:

```text output
Tijdstip : 2026-12-01 09:14:22
Melding  : Cannot find any service with service name 'OnbekendeService'.
Type     : Microsoft.PowerShell.Commands.ServiceCommandException
Regel    : 2
FoutID   : NoServiceFoundForGivenName,Microsoft.PowerShell.Commands.GetServiceCommand
```

## Veelvoorkomende fouten

- **`catch` wordt nooit bereikt.** De meest voorkomende oorzaak is dat `-ErrorAction Stop` ontbreekt bij de cmdlet in het `try`-blok, waardoor de fout non-terminating blijft.
- **Leeg `catch`-blok (`catch {}`).** Fouten worden stilzwijgend ingeslikt, waardoor je bij problemen geen enkel spoor hebt. Log op zijn minst een waarschuwing of schrijf de melding weg.
- **Externe programma's (.exe) triggeren geen `catch`.** Opdrachten zoals `robocopy.exe` of `net.exe` geven geen PowerShell-exception maar een exitcode via `$LASTEXITCODE`. Controleer `$LASTEXITCODE` handmatig en gebruik `throw` als de code een fout aangeeft.
- **Verkeerde volgorde van `catch`-blokken.** Als het algemene `catch {}` boven een specifiek `catch [System.UnauthorizedAccessException]` staat, wordt het specifieke blok nooit bereikt.

## Controle achteraf

1. Test het script bewust met een foutscenario (bijvoorbeeld een niet-bestaand pad of een onbereikbare computernaam) en controleer of het `catch`-blok daadwerkelijk wordt uitgevoerd.
2. Controleer of het `finally`-blok eventuele sessies, bestanden of transcripts netjes sluit, ook wanneer er een fout optreedt.
3. Controleer bij een geplande taak of het script bij een kritieke fout een exitcode ongelijk aan `0` teruggeeft (`exit 1`), zodat Task Scheduler de mislukking registreert.

---
id: powershell-remoting-invoke-command
title: PowerShell Remoting: WinRM, Invoke-Command en Enter-PSSession
category: automatisering
subcategory: PowerShell
description: Windows-computers en servers op afstand beheren met PowerShell Remoting via WinRM, inclusief inschakelen, interactieve sessies, parallelle opdrachten met Invoke-Command en veelvoorkomende verbindingsfouten.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [PowerShell, WinRM, Windows Server]
tags: [powershell remoting, winrm, Invoke-Command, Enter-PSSession, New-PSSession, Remove-PSSession, Enable-PSRemoting, Test-WSMan, TrustedHosts, remote beheer, op afstand beheren, Kerberos, double hop, ScriptBlock, ComputerName, poort 5985, poort 5986, PSSession]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [powershell-basis, powershell-secrets-credentials, windows-firewall-regels, remote-desktop-inschakelen-gebruiken, powershell-foutafhandeling-try-catch]
status: official
errorcodes: []
source: Microsoft Learn - PowerShell Remoting over WS-Man | https://learn.microsoft.com/en-us/powershell/scripting/security/remoting/wsman-remoting-in-powershell | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Invoke-Command | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/invoke-command | official | niet live gecontroleerd (2026-12)
---
## Doel

Met PowerShell Remoting voer je opdrachten en scripts uit op een of tientallen Windows-servers tegelijk, zonder dat je via Remote Desktop (RDP) een grafische sessie hoeft te openen. Dat bespaart geheugen op de server, is veel sneller en maakt beheertaken reproduceerbaar.

Op Windows gebruikt PowerShell Remoting standaard **WinRM** (Windows Remote Management, gebaseerd op het WS-Man-protocol):

| Eigenschap | HTTP (standaard) | HTTPS (aanbevolen buiten domein) |
| --- | --- | --- |
| TCP-poort | `5985` | `5986` |
| Versleuteling | Inhoud versleuteld via Kerberos/Negotiate binnen AD-domein | Volledige TLS-versleuteling met certificaat |
| Typisch gebruik | Active Directory-domein | Workgroup, DMZ of onvertrouwde netwerken |

## Voorbereiding en inschakelen

Op Windows Server (vanaf 2012 R2) staat PowerShell Remoting meestal standaard aan. Op Windows 10/11-clients en soms op gehardende servers moet je het eerst inschakelen als administrator.

Controleer eerst of WinRM al bereikbaar is vanaf je beheerstation:

```powershell safe
Test-WSMan -ComputerName SRV-APP01
```

Schakel PowerShell Remoting in op de doelcomputer (start de `WinRM`-service, maakt een listener aan en opent de firewallregel):

```powershell change admin
Enable-PSRemoting -Force
```

> [!LET OP] `Enable-PSRemoting` weigert op Windows-clients standaard als een netwerkadapter op het profiel **Public** staat. Zet het netwerkprofiel eerst op **Private** of **Domain**, of controleer de firewallregels bewust.

## Interactieve sessie met `Enter-PSSession`

Voor handmatig onderzoek op één server open je een interactieve sessie (vergelijkbaar met SSH). De prompt verandert in `[SRV-APP01]: PS C:\...>` zodat je altijd ziet op welke machine je werkt.

```powershell safe
Enter-PSSession -ComputerName SRV-APP01
```

Met `Exit-PSSession` (of `exit`) sluit je de sessie en keer je terug naar je lokale prompt.

## Opdrachten op meerdere servers met `Invoke-Command`

Voor automatisering en bulkbeheer gebruik je `Invoke-Command`. PowerShell voert het `ScriptBlock` standaard parallel uit op maximaal 32 computers tegelijk en voegt automatisch de eigenschap `PSComputerName` toe aan elk resultaat.

```powershell safe
$servers = @('SRV-APP01', 'SRV-APP02', 'SRV-FILE01')

Invoke-Command -ComputerName $servers -ScriptBlock {
    Get-Service -Name 'Spooler', 'W32Time' | Select-Object Name, Status
}
```

### Lokale variabelen meegeven met `$using:`

Een variabele die je op je beheerstation definieert bestaat niet op de externe server. Met de scope-modifier `$using:` stuur je de waarde veilig mee:

```powershell safe
$serviceNaam = 'W32Time'

Invoke-Command -ComputerName 'SRV-APP01', 'SRV-APP02' -ScriptBlock {
    Get-Service -Name $using:serviceNaam | Select-Object Name, Status, StartType
}
```

### Herbruikbare sessies (`New-PSSession`)

Als je meerdere opdrachten achter elkaar op dezelfde servers uitvoert, bouw dan eenmalig sessies op en sluit ze achteraf netjes af:

```powershell safe
$sessies = New-PSSession -ComputerName 'SRV-APP01', 'SRV-APP02'
try {
    Invoke-Command -Session $sessies -ScriptBlock { hostname }
    Invoke-Command -Session $sessies -ScriptBlock { (Get-CimInstance Win32_OperatingSystem).LastBootUpTime }
}
finally {
    Remove-PSSession -Session $sessies
}
```

## Werken buiten een Active Directory-domein (Workgroup)

Binnen een AD-domein regelt Kerberos automatisch de wederzijdse authenticatie op basis van de hostnaam. In een workgroup (of als je verbindt via IP-adres) moet je op het **beheerstation** de doelhost toevoegen aan `TrustedHosts` en expliciet credentials meegeven met `-Credential`:

```powershell change admin
Set-Item -Path WSMan:\localhost\Client\TrustedHosts -Value '192.0.2.20' -Concatenate -Force
$cred = Get-Credential
Invoke-Command -ComputerName '192.0.2.20' -Credential $cred -ScriptBlock { Get-Date }
```

> [!WAARSCHUWING] Zet `TrustedHosts` in productie nooit op `*` (alle hosts). Beperk de lijst tot specifieke IP-adressen of hostnamen, of configureer WinRM over HTTPS (poort 5986) met een vertrouwd certificaat.

## Voorbeelduitvoer

Voorbeelduitvoer van `Invoke-Command` op twee servers:

```text output
Name    Status  PSComputerName RunspaceId
----    ------  -------------- ----------
Spooler Running SRV-APP01      4b9c1f2a-11a0-4e2b-9a88-0123456789ab
W32Time Running SRV-APP01      4b9c1f2a-11a0-4e2b-9a88-0123456789ab
Spooler Stopped SRV-APP02      7d2e8c10-99b1-4c7d-8123-abcdef012345
W32Time Running SRV-APP02      7d2e8c10-99b1-4c7d-8123-abcdef012345
```

## Veelvoorkomende fouten

- **WinRM cannot complete the operation / poort 5985 geblokkeerd.** Controleer met `Test-NetConnection -ComputerName SRV-APP01 -Port 5985` of de firewall verkeer toelaat en of de service `WinRM` draait op de doelmachine.
- **Access is denied.** Het gebruikte account moet standaard lid zijn van de lokale groep `Administrators` of `Remote Management Users` op de doelserver.
- **Lokale variabele is leeg op de remote server.** Je bent `$using:` vergeten voor een variabele die buiten het `ScriptBlock` is gedeclareerd.
- **Double-hop-probleem.** Vanuit een remote sessie op Server A kun je standaard niet met je eigen Kerberos-ticket doorverbinden naar een share of database op Server B (dat geeft *Access is denied*). Kopieer bestanden vanaf je beheerstation met `Copy-Item -ToSession`, of gebruik beheerde delegatie (zoals Resource-Based Constrained Delegation).
- **Verbinding via IP-adres mislukt in een domein.** Kerberos werkt op basis van SPN's (hostnamen), niet op IP-adressen. Gebruik altijd de FQDN of computernaam.

## Controle achteraf

1. `Test-WSMan -ComputerName <server>` geeft de `wsmid` en protocolversie terug zonder foutmelding.
2. Een eenvoudige test met `Invoke-Command -ComputerName <server> -ScriptBlock { $env:COMPUTERNAME }` toont de juiste computernaam.
3. Controleer dat openstaande sessies zijn opgeruimd met `Get-PSSession` (leeg resultaat).

---
id: bash-tekstverwerking-awk-sed-cut
title: Tekstverwerking in Bash met cut, sed en awk
category: automatisering
subcategory: Bash en Linux
description: Praktische naslag voor het filteren, opsplitsen en bewerken van logbestanden en tekstuitvoer in Linux met cut, sed en awk, inclusief voorbeelden en veelgemaakte fouten.
kind: reference
platform: Linux (Ubuntu/Debian/RHEL), Bash
difficulty: gemiddeld
tech: [Bash, Linux, awk, sed, cut]
tags: [bash, tekstverwerking, text processing, awk, sed, cut, sort, uniq, tr, pipes, pipeline, kolommen, delimiter, vervangen, replace, logbestanden analyseren, csv, /etc/passwd, stream editor, filteren]
wp: [B1-K2-W2, B1-K3-W1]
related: [bash-scriptbasis, linux-zoeken-find-grep, regex-reguliere-expressies-beheer, linux-troubleshooting-logs, bash-backup-cron]
status: official
errorcodes: []
source: GNU Coreutils - cut invocation | https://www.gnu.org/software/coreutils/manual/html_node/cut-invocation.html | official | niet live gecontroleerd (2026-12)
source: GNU sed Manual | https://www.gnu.org/software/sed/manual/sed.html | official | niet live gecontroleerd (2026-12)
source: GNU Awk User's Guide | https://www.gnu.org/software/gawk/manual/gawk.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Op Linux-servers bestaan bijna alle configuratiebestanden en logboeken uit platte tekst. Met `cut`, `sed` en `awk` haal je snel de juiste kolommen op, pas je regels geautomatiseerd aan en tel je patronen in duizenden logregels, zonder een volledig Python-script te hoeven schrijven.

## Welk gereedschap kies je?

| Tool | Sterk in | Beperking | Typisch voorbeeld |
| --- | --- | --- | --- |
| `cut` | Snel kolommen of tekens knippen bij één vast scheidingsteken | Kan niet overweg met meerdere spaties als één scheidingsteken; geen kolomvolgorde wijzigen | Gebruikersnamen uit `/etc/passwd` halen |
| `sed` | Zoeken en vervangen, regels verwijderen of selecteren (stream editor) | Minder overzichtelijk voor rekenen of kolomlogica | Een instelling in een configuratiebestand vervangen |
| `awk` | Kolommen verwerken (ook bij variabele witruimte), voorwaarden, tellingen en totalen | Iets uitgebreidere syntaxis | Top 5 IP-adressen of foutcodes uit een webserverlog halen |

## Kolommen knippen met `cut`

Gebruik `-d` voor het scheidingsteken (delimiter) en `-f` voor het veldnummer (field). Met `-c` knip je op tekenpositie.

```bash safe
# Veld 1 (gebruikersnaam) en veld 7 (shell) uit /etc/passwd, gescheiden door ':'
cut -d ':' -f 1,7 /etc/passwd

# Eerste 15 tekens van elke regel (bijvoorbeeld datum/tijd in syslog)
cut -c 1-15 /var/log/syslog | head -n 5
```

## Tekst aanpassen en filteren met `sed`

`sed` leest regel voor regel en voert een bewerking uit. Standaard schrijft `sed` het resultaat naar het scherm (`stdout`) en blijft het bronbestand ongewijzigd.

```bash safe
# Vervang 'http://' door 'https://' op het scherm (g = alle keren per regel)
sed 's|http://|https://|g' /etc/app/urls.txt

# Toon alleen regel 10 tot en met 20 (-n onderdrukt standaarduitvoer, p print)
sed -n '10,20p' /var/log/nginx/access.log

# Verberg lege regels en commentaarregels die met '#' beginnen
sed '/^$/d; /^#/d' /etc/ssh/sshd_config
```

> [!TIP] Als je tekst vervangt waarin slashes (`/`) voorkomen, zoals URL's of bestandspaden, gebruik dan `|` of `#` als scheidingsteken in `sed` (bijvoorbeeld `s|/var/www|/srv/www|g`). Dat voorkomt onleesbare escapes zoals `\/`.

Wil je een bestand rechtstreeks aanpassen, gebruik dan `-i.bak` zodat `sed` eerst automatisch een kopie maakt:

```bash change
sed -i.bak 's/^PermitRootLogin yes/PermitRootLogin no/' /tmp/sshd_config.test
```

## Kolommen, filters en tellingen met `awk`

`awk` splitst elke regel automatisch op witruimte (een of meer spaties/tabs) in velden: `$1` is het eerste veld, `$2` het tweede, `$NF` het laatste veld en `$0` de hele regel. Met `-F` stel je een ander scheidingsteken in.

```bash safe
# Gebruikers met UID >= 1000 tonen uit /etc/passwd
awk -F ':' '$3 >= 1000 { print $1, $3, $7 }' /etc/passwd

# Schijfgebruik tonen van mountpoints boven 80% (header overslaan met NR > 1)
df -hP | awk 'NR > 1 && +$5 > 80 { print $6, $5 }'

# Aantal regels met HTTP-status 500 tellen in een access.log
awk '$9 == 500 { teller++ } END { print "Aantal 500-fouten:", teller+0 }' /var/log/nginx/access.log
```

## Combineren in een pipeline (praktijkvoorbeeld)

De echte kracht zit in het combineren met `sort`, `uniq` en `head`. Onderstaand commando haalt de 5 meest voorkomende client-IP-adressen (veld 1) uit een Nginx-accesslog:

```bash safe
awk '{ print $1 }' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -n 5
```

## Voorbeelduitvoer

Voorbeelduitvoer van de bovenstaande pipeline (fictieve IP-adressen uit documentatiereeks RFC 5737):

```text output
    412 198.51.100.24
    187 203.0.113.15
     94 198.51.100.88
     31 203.0.113.42
     12 192.0.2.10
```

Voorbeelduitvoer van `awk -F ':' '$3 >= 1000 { print $1, $3, $7 }' /etc/passwd`:

```text output
beheerder 1000 /bin/bash
stage01 1001 /bin/bash
nobody 65534 /usr/sbin/nologin
```

## Veelvoorkomende fouten

- **Dubbele aanhalingstekens bij `awk`.** Als je `awk "{ print $1 }"` gebruikt, vult Bash `$1` in (het eerste scriptargument, meestal leeg) voordat `awk` start. Zet `awk`-programma's altijd tussen **enkele** aanhalingstekens (`'...'`).
- **`cut` gebruiken op uitvoer met meerdere spaties.** Uitvoer van `ls -l`, `ps aux` of `df -h` heeft variabele aantallen spaties. `cut -d ' '` levert dan verschoven of lege kolommen op; gebruik daar `awk` voor.
- **`sed -i` direct op productieconfiguratie.** Test je `sed`-expressie altijd eerst zonder `-i` (uitvoer naar scherm), en gebruik daarna `-i.bak` zodat je kunt vergelijken met `diff`.
- **`uniq` zonder voorafgaand `sort`.** `uniq` telt alleen opeenvolgende gelijke regels samen. Voer altijd eerst `sort` uit voordat je `uniq -c` aanroept.

## Controle achteraf

1. Vergelijk na een `sed -i.bak`-wijziging het origineel en het nieuwe bestand met `diff -u bestand.bak bestand`.
2. Controleer bij een `awk`-telling of een leeg resultaat netjes `0` toont (door `teller+0` te gebruiken in het `END`-blok).
3. Verwijder tijdelijke `.bak`-bestanden pas als de dienst of configuratie getest en herladen is.

---
id: git-basis-versiebeheer-scripts
title: Git basis: versiebeheer voor beheerscripts en configuraties
category: automatisering
subcategory: Versiebeheer
description: Basisgebruik van Git voor systeembeheerders: een repository opzetten, wijzigingen vastleggen, branches maken, samenwerken met een remote en voorkomen dat wachtwoorden in Git belanden.
kind: procedure
platform: Windows, Linux, macOS
difficulty: beginner
tech: [Git, PowerShell, Bash]
tags: [git, versiebeheer, version control, repository, repo, git init, git clone, git status, git add, git commit, git diff, git log, branch, merge, git pull, git push, git switch, git restore, .gitignore, scripts beheren, secrets, configuratiebeheer]
wp: [B1-K2-W2, B1-K3-W1, P2-K1-W2]
related: [powershell-basis, bash-scriptbasis, powershell-secrets-credentials, ansible-concept-playbook, wijzigingsbeheer-rfc-sjabloon]
status: official
errorcodes: []
source: Git Documentation - Reference Manual | https://git-scm.com/docs | official | niet live gecontroleerd (2026-12)
source: Pro Git Book | https://git-scm.com/book/en/v2 | official | niet live gecontroleerd (2026-12)
---
## Doel

Zonder versiebeheer ontstaan al snel mappen vol bestanden zoals `backup_v2.ps1`, `backup_nieuw.ps1` en `backup_definitief_echt.ps1`. Niemand weet meer welke versie op de server draait of waarom een regel is aangepast. Met Git leg je elke wijziging met auteur, datum en reden vast, kun je veilig experimenteren op een aparte branch en rol je fouten binnen enkele seconden terug.

## De drie werkgebieden van Git

| Gebied | Betekenis | Belangrijkste commando's |
| --- | --- | --- |
| **Working Directory** | De bestanden op je schijf zoals je ze nu bewerkt | Bewerken in je editor, `git status`, `git diff` |
| **Staging Area (Index)** | De wijzigingen die je klaargezet hebt voor de volgende commit | `git add`, `git restore --staged` |
| **Repository (`.git`)** | De opgeslagen geschiedenis van alle commits (lokaal en op een remote server) | `git commit`, `git log`, `git push`, `git pull` |

## Eenmalige basisconfiguratie

Stel op een nieuw werkstation eerst je naam, e-mailadres en standaard branchnaam in:

```bash change
git config --global user.name "Sanne de Vries"
git config --global user.email "s.devries@voorbeeld.local"
git config --global init.defaultBranch main
```

Controleer je instellingen:

```bash safe
git config --list
```

## Dagelijkse workflow voor beheerscripts

Start een nieuwe lokale repository in je scriptmap, of haal een bestaande repository op vanaf een centrale Git-server (zoals GitLab, GitHub of Azure DevOps):

```bash change
# Nieuwe repository aanmaken in de huidige map
git init

# Of een bestaande repository klonen
git clone https://git.voorbeeld.local/beheer/scripts.git
```

Maak een `.gitignore`-bestand aan voordat je de eerste commit doet, zodat logbestanden, tijdelijke bestanden en geheimen nooit per ongeluk worden meegenomen:

```text safe
# Voorbeeld .gitignore voor een beheer-repository
*.log
*.bak
*.tmp
.env
*.pfx
*.key
secrets/
```

> [!GEVAAR] Commit nooit wachtwoorden, API-sleutels, privésleutels of `.pfx`-certificaten in Git. Zelfs als je het bestand in een latere commit verwijdert, blijft het zichtbaar in de Git-geschiedenis. Gebruik omgevingsvariabelen of een secret-kluis.

Bekijk je wijzigingen, zet ze klaar (stage) en leg ze vast (commit):

```bash safe
git status
git diff
```

```bash change
git add backup-controle.ps1 .gitignore
git commit -m "Voeg controle op vrije schijfruimte toe aan backupscript"
```

Bekijk de geschiedenis compact:

```bash safe
git log --oneline -n 10
```

## Werken met branches en een remote server

Voor grotere wijzigingen of nieuwe scripts maak je een aparte branch. Zo blijft `main` altijd in een werkende, geteste staat.

```bash change
# Nieuwe branch maken en direct overstappen
git switch -c feature/logrotatie

# Na het testen en committen: terug naar main en samenvoegen
git switch main
git merge feature/logrotatie

# Bijwerken en versturen naar de centrale server
git pull
git push
```

## Wijzigingen veilig terugdraaien

- Lokale, nog niet-gecommitte wijzigingen in een bestand ongedaan maken:

```bash change
git restore backup-controle.ps1
```

- Een eerder gecommitte wijziging netjes terugdraaien met een nieuwe tegengestelde commit (veilig voor gedeelde branches):

```bash change
git revert a1b2c3d
```

> [!WAARSCHUWING] Vermijd `git reset --hard` op commits die al naar een remote zijn gepusht; daarmee gooi je lokale wijzigingen definitief weg en herschrijf je de gedeelde geschiedenis.

## Voorbeelduitvoer

Voorbeelduitvoer van `git status` en `git log --oneline -n 3`:

```text output
On branch main
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   backup-controle.ps1

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	test-uitvoer.csv
```

```text output
f4e812a Voeg controle op vrije schijfruimte toe aan backupscript
c91b04d Voeg .gitignore toe voor logs en secrets
3a7d55e Eerste opzet beheerscripts
```

## Veelvoorkomende fouten

- **Push wordt geweigerd (`non-fast-forward`).** Iemand anders heeft intussen naar dezelfde branch gepusht. Voer eerst `git pull` uit, los eventuele conflicten op en push daarna opnieuw.
- **Merge conflict.** Twee personen hebben dezelfde regels aangepast. Git markeert de conflicterende regels met `<<<<<<<`, `=======` en `>>>>>>>`. Kies handmatig de juiste code, verwijder de markeringen, doe `git add <bestand>` en rond af met `git commit`.
- **Gevoelige gegevens toch gecommit.** Beschouw het wachtwoord of de sleutel als gecompromitteerd en vervang (roteer) deze direct; alleen verwijderen uit de laatste commit is niet genoeg.
- **Verkeerde regeleinden (CRLF vs. LF) tussen Windows en Linux.** Een Bash-script dat op Windows met CRLF is opgeslagen geeft op Linux fouten zoals `\r: command not found`. Gebruik een `.gitattributes`-bestand met `*.sh text eol=lf` zodat Bash-scripts altijd LF behouden.

## Controle achteraf

1. `git status` meldt `nothing to commit, working tree clean`.
2. `git log --oneline -n 5` toont duidelijke, beschrijvende commitberichten.
3. Controleer met `git status --ignored` of log- en secretbestanden netjes door `.gitignore` worden genegeerd.

---
id: ansible-concept-playbook
title: Ansible: concept, inventory en een eerste playbook
category: automatisering
subcategory: Configuratiebeheer
description: Uitleg over agentless configuratiebeheer met Ansible, idempotentie, de opbouw van een inventory en een eerste YAML-playbook met dry-run en handlers.
kind: concept
platform: Linux (control node), Linux / Windows (managed nodes)
difficulty: gemiddeld
tech: [Ansible, YAML, SSH, Linux]
tags: [ansible, playbook, inventory, configuration management, configuratiebeheer, infrastructure as code, iac, idempotentie, idempotent, yaml, ansible-playbook, ad-hoc, ssh, winrm, modules, handlers, check mode, --check, automatisering, become]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [linux-ssh-sleutels, git-basis-versiebeheer-scripts, bash-scriptbasis, powershell-remoting-invoke-command, linux-apt-pakketbeheer]
status: official
errorcodes: []
source: Ansible Documentation - Getting Started | https://docs.ansible.com/ansible/latest/getting_started/index.html | official | niet live gecontroleerd (2026-12)
source: Ansible Documentation - Intro to Playbooks | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_intro.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Wanneer je dezelfde configuratie op vijf, twintig of honderd servers moet uitrollen en gelijk houden, wordt handmatig inloggen of losse scripts draaien foutgevoelig. **Ansible** is een configuratiebeheer-tool (*Infrastructure as Code*) waarmee je in leesbare YAML-bestanden beschrijft in welke **gewenste eindstaat** een server moet staan.

Twee kernkenmerken van Ansible:
- **Agentless**: je hoeft geen aparte Ansible-agent op doelservers te installeren. Ansible verbindt vanaf één **control node** (Linux) via **SSH** naar Linux-servers (en via **WinRM** of SSH naar Windows-servers).
- **Idempotentie**: je kunt hetzelfde playbook gerust twee of tien keer uitvoeren. Staat een pakket al geïnstalleerd of heeft een bestand al de juiste inhoud, dan doet Ansible niets (`ok`) in plaats van het opnieuw te wijzigen (`changed`).

## Kernbegrippen

| Begrip | Uitleg |
| --- | --- |
| **Control node** | De Linux-machine waarop Ansible is geïnstalleerd en vanwaar je playbooks start |
| **Managed node** | De server of netwerkswitch die door Ansible wordt beheerd |
| **Inventory** | Bestand (INI of YAML) met alle doelhosts, opgedeeld in groepen zoals `[webservers]` |
| **Playbook** | YAML-bestand met één of meer *plays* die taken koppelen aan hostgroepen |
| **Task** | Eén concrete stap binnen een play, uitgevoerd door een module |
| **Module** | Bouwsteen voor een specifieke actie, bijvoorbeeld `ansible.builtin.apt`, `copy` of `service` |
| **Handler** | Speciale taak (zoals een service herladen) die alleen draait als een andere taak iets heeft gewijzigd (`notify`) |
| **Become** | Rechtenverhoging op de doelserver (meestal `sudo` op Linux) |

## Vergelijking: los beheerscript vs. Ansible playbook

| Aspect | Los Bash-/PowerShell-script | Ansible playbook |
| --- | --- | --- |
| **Stijl** | Imperatief: je beschrijft elke stap hoe iets moet | Declaratief: je beschrijft de gewenste eindstaat |
| **Herhaalbaarheid** | Zelf controles schrijven (`if [ ! -f ... ]`) | Standaard idempotent via ingebouwde modules |
| **Meerdere servers** | Zelf lussen en SSH/WinRM-afhandeling bouwen | Ingebouwde inventory en parallelle uitvoering |
| **Vooraf testen** | Lastig zonder eigen `-WhatIf`-logica | Ingebouwde check-mode (`--check --diff`) |

## Stap 1: Inventory maken en bereikbaarheid testen

Maak een bestand `inventory.ini` met fictieve webservers en een SSH-gebruiker:

```ini safe
[webservers]
web01.voorbeeld.local ansible_host=192.0.2.10
web02.voorbeeld.local ansible_host=192.0.2.11

[webservers:vars]
ansible_user=beheerder
```

Test met een ad-hoc commando of SSH en Python op de doelservers werken (de module `ping` doet geen ICMP-ping, maar test daadwerkelijk aanmelden en Python-uitvoering):

```bash safe
ansible webservers -i inventory.ini -m ansible.builtin.ping
```

## Stap 2: Een eerste playbook schrijven

Sla onderstaand playbook op als `webserver.yml`. Het installeert Nginx, plaatst een eenvoudige startpagina en herlaadt de service alleen wanneer het bestand daadwerkelijk is gewijzigd.

```yaml safe
# webserver.yml
- name: Basisconfiguratie voor webservers
  hosts: webservers
  become: true

  tasks:
    - name: Installeer Nginx via apt
      ansible.builtin.apt:
        name: nginx
        state: present
        update_cache: true

    - name: Plaats standaard startpagina
      ansible.builtin.copy:
        content: "Welkom op {{ inventory_hostname }}\n"
        dest: /var/www/html/index.html
        owner: www-data
        group: www-data
        mode: "0644"
      notify: Herlaad Nginx

    - name: Zorg dat Nginx actief is bij opstarten
      ansible.builtin.service:
        name: nginx
        state: started
        enabled: true

  handlers:
    - name: Herlaad Nginx
      ansible.builtin.service:
        name: nginx
        state: reloaded
```

> [!LET OP] In YAML telt elke spatie voor de inspringing (gebruik standaard 2 spaties, nooit tabs). Eén verkeerd uitgelijnde regel zorgt direct voor een syntaxfout.

## Stap 3: Controleren en uitvoeren

Controleer eerst de YAML-syntaxis en draai daarna een dry-run (`--check --diff`) om te zien wat er zou veranderen:

```bash safe
ansible-playbook -i inventory.ini webserver.yml --syntax-check
ansible-playbook -i inventory.ini webserver.yml --check --diff
```

Voer het playbook vervolgens echt uit (voeg `--ask-become-pass` of `-K` toe als `sudo` om een wachtwoord vraagt):

```bash change
ansible-playbook -i inventory.ini webserver.yml -K
```

## Voorbeelduitvoer

Voorbeelduitvoer bij een tweede keer draaien van hetzelfde playbook (idempotent: `changed=0`):

```text output
PLAY [Basisconfiguratie voor webservers] ***************************************

TASK [Gathering Facts] *********************************************************
ok: [web01.voorbeeld.local]
ok: [web02.voorbeeld.local]

TASK [Installeer Nginx via apt] ************************************************
ok: [web01.voorbeeld.local]
ok: [web02.voorbeeld.local]

TASK [Plaats standaard startpagina] ********************************************
ok: [web01.voorbeeld.local]
ok: [web02.voorbeeld.local]

TASK [Zorg dat Nginx actief is bij opstarten] **********************************
ok: [web01.voorbeeld.local]
ok: [web02.voorbeeld.local]

PLAY RECAP *********************************************************************
web01.voorbeeld.local      : ok=4    changed=0    unreachable=0    failed=0
web02.voorbeeld.local      : ok=4    changed=0    unreachable=0    failed=0
```

## Veelvoorkomende fouten

- **YAML-syntaxfout door tabs of foute inspringing.** Gebruik altijd spaties en valideer met `ansible-playbook --syntax-check`.
- **`UNREACHABLE! Failed to connect to the host via ssh`.** De SSH-sleutel is nog niet uitgerold met `ssh-copy-id`, de gebruiker klopt niet, of de firewall op de managed node blokkeert poort 22.
- **`Missing sudo password`.** Je hebt `become: true` gebruikt terwijl het account geen passwordless `sudo` heeft. Draai het playbook met `-K` (`--ask-become-pass`).
- **`ansible.builtin.shell` gebruiken voor alles.** De `shell`-module voert altijd blind een commando uit en meldt elke keer `changed`, waardoor je de idempotentie verliest. Kies waar mogelijk een specifieke module (`apt`, `copy`, `lineinfile`, `user`, `service`).

## Controle achteraf

1. Draai het playbook een tweede keer: in de `PLAY RECAP` moet `changed=0` en `failed=0` staan als bewijs dat het playbook idempotent is.
2. Controleer op de webservers of de dienst draait (`systemctl status nginx`) en de pagina reageert (`curl http://192.0.2.10`).
3. Zet `inventory.ini` en `webserver.yml` onder versiebeheer in Git (zonder wachtwoorden of privésleutels).

---
id: regex-reguliere-expressies-beheer
title: Reguliere expressies (regex) voor systeem- en netwerkbeheer
category: automatisering
subcategory: Tekstverwerking
description: Praktische uitleg en spiekbrief voor reguliere expressies (regex) bij loganalyse, tekst zoeken en invoervalidatie in PowerShell, grep, sed en Python.
kind: reference
platform: Platformonafhankelijk (PowerShell, Linux, Python)
difficulty: gemiddeld
tech: [Regex, PowerShell, Bash, grep, Python]
tags: [regex, reguliere expressies, regular expressions, grep -E, Select-String, -match, -replace, patroonherkenning, pattern matching, loganalyse, ip-adres regex, ankers, kwantoren, groepen, escape, tekst zoeken, validatie]
wp: [B1-K2-W2, B1-K3-W1]
related: [bash-tekstverwerking-awk-sed-cut, linux-zoeken-find-grep, powershell-basis, logs-verzamelen-interpreteren, python-systeembeheer]
status: official
errorcodes: []
source: Microsoft Learn - about_Regular_Expressions (PowerShell) | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_regular_expressions | official | niet live gecontroleerd (2026-12)
source: GNU grep Manual - Regular Expressions | https://www.gnu.org/software/grep/manual/html_node/Regular-Expressions.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Met een gewone zoekopdracht vind je alleen exacte tekst zoals `ERROR`. Met een **reguliere expressie (regex)** beschrijf je een *patroon*, bijvoorbeeld "een regel die begint met een datum gevolgd door `ERROR` of `CRITICAL` en een IP-adres". Regex is een standaardvaardigheid in vrijwel elke beheertool: `grep -E`, `sed`, `awk`, PowerShell (`-match`, `-replace`, `Select-String`) en Python (`re`).

## Belangrijkste bouwstenen

### Tekenklassen

| Patroon | Betekenis | Voorbeeldmatch |
| --- | --- | --- |
| `.` | Elk willekeurig teken (behalve nieuwe regel) | `a`, `5`, `-` |
| `\d` | Eén cijfer (`0-9`) | `7` |
| `\w` | Letter, cijfer of underscore (`_`) | `A`, `9`, `_` |
| `\s` | Witruimte (spatie of tab) | ` ` |
| `[a-z0-9]` | Eén teken uit de opgegeven set | `k`, `3` |
| `[^0-9]` | Eén teken dat **niet** in de set zit | `x`, `@` |

### Kwantoren (hoe vaak?)

| Patroon | Betekenis | Voorbeeld |
| --- | --- | --- |
| `*` | 0 of meer keer | `ab*` matcht `a`, `ab`, `abbb` |
| `+` | 1 of meer keer | `\d+` matcht `4`, `404`, `2026` |
| `?` | 0 of 1 keer (optioneel) | `https?` matcht `http` en `https` |
| `{n}` | Precies `n` keer | `\d{4}` matcht `2026` |
| `{n,m}` | Tussen `n` en `m` keer | `\d{1,3}` matcht `8`, `42`, `192` |

### Ankers, groepen en escapen

| Patroon | Betekenis | Voorbeeld |
| --- | --- | --- |
| `^` | Begin van de regel | `^ERROR` matcht alleen als de regel met `ERROR` start |
| `$` | Einde van de regel | `\.log$` matcht bestandsnamen op `.log` |
| `\b` | Woordgrens | `\broot\b` matcht `root`, niet `chroot` |
| `(a\|b)` | Groep met keuze (OF) | `(ERROR\|WARN)` matcht `ERROR` of `WARN` |
| `\` | Escape: behandel speciaal teken letterlijk | `\.` matcht een echte punt, niet "elk teken" |

## Praktijkpatronen voor beheerders

| Doel | Patroon | Aandachtspunt |
| --- | --- | --- |
| ISO-datum (`JJJJ-MM-DD`) | `\d{4}-\d{2}-\d{2}` | Controleert formaat, niet of maand `99` bestaat |
| Fout- of waarschuwingsregels | `(ERROR\|WARN\|CRITICAL)` | Gebruik hoofdletterongevoelig zoeken als logs variëren |
| Eenvoudig IPv4-patroon | `\b(\d{1,3}\.){3}\d{1,3}\b` | Handig voor logzoeken; controleert geen bereik `0-255` |
| Bestandsnaam met `.conf` | `^[a-zA-Z0-9_-]+\.conf$` | Ankers `^` en `$` dwingen volledige match af |

## Gebruik in PowerShell

PowerShell gebruikt standaard .NET-regex en is bij `-match` en `-replace` **hoofdletterongevoelig** (gebruik `-cmatch` voor hoofdlettergevoelig). De gevonden match en eventuele groepen komen in de automatische hashtable `$Matches`.

```powershell safe
# Controleren of een servernaam aan de naamconventie SRV-XXX01 voldoet
$naam = 'SRV-APP02'
if ($naam -match '^SRV-[A-Z]{2,5}\d{2}$') {
    Write-Output "Geldige servernaam: $($Matches[0])"
}

# Alle regels met ERROR of WARN uit een logbestand halen
Select-String -Path 'C:\Beheer\logs\app.log' -Pattern '(ERROR|WARN)'

# IP-adressen anonimiseren in een tekstregel
$regel = 'Login mislukt vanaf 198.51.100.24 voor gebruiker jansen'
$regel -replace '\b(\d{1,3}\.){3}\d{1,3}\b', '[IP-VERBORGEN]'
```

## Gebruik in Linux (`grep -E`)

Gebruik bij `grep` vrijwel altijd `-E` (Extended Regular Expressions), zodat `+`, `?`, `|` en `(...)` werken zonder extra backslashes. Let op dat `grep -E` geen `\d` ondersteunt; gebruik daar `[0-9]` (of `grep -P` voor PCRE op GNU Linux).

```bash safe
# Zoek mislukte SSH-aanmeldingen met een IPv4-adres in auth.log
grep -E 'Failed password.*([0-9]{1,3}\.){3}[0-9]{1,3}' /var/log/auth.log

# Zoek regels die beginnen met een ISO-datum en ERROR of CRIT bevatten
grep -E '^[0-9]{4}-[0-9]{2}-[0-9]{2}.*(ERROR|CRIT)' /var/log/applicatie.log
```

## Voorbeelduitvoer

Voorbeelduitvoer van de PowerShell-voorbeelden:

```text output
Geldige servernaam: SRV-APP02
Login mislukt vanaf [IP-VERBORGEN] voor gebruiker jansen
```

Voorbeelduitvoer van `grep -E` op een fictief logbestand:

```text output
2026-12-01 08:12:04 ERROR Verbinding met database 192.0.2.30 verbroken
2026-12-01 08:15:19 CRIT  Schijfruimte op /var onder 5%
```

## Veelvoorkomende fouten

- **De punt (`.`) niet escapen.** Het patroon `192.0.2.1` matcht ook `192X0Y2Z1` omdat `.` voor elk willekeurig teken staat. Schrijf altijd `\.` als je een letterlijke punt bedoelt.
- **`\d` gebruiken in `grep -E`.** Standaard POSIX ERE kent `\d` niet en zoekt dan naar de letter `d`. Gebruik `[0-9]` in `grep -E` en `sed`, of `grep -P` als GNU PCRE beschikbaar is.
- **Greedy matching (`.*`).** Kwantoren zoals `*` en `+` zijn standaard "gulzig" en pakken zoveel mogelijk tekst. In `"a" en "b"` matcht `".*"` de hele string `"a" en "b"` in plaats van alleen `"a"`. Gebruik `"[^"]*"` (of non-greedy `.*?` waar ondersteund).
- **Regex gebruiken voor complexe JSON, XML of HTML.** Gebruik daarvoor echte parsers (`ConvertFrom-Json`, `jq`, Python `json`), niet een ingewikkelde regex.

## Controle achteraf

1. Test je patroon altijd op zowel **positieve** voorbeelden (moeten matchen) als **negatieve** voorbeelden (mogen niet matchen, zoals te lange namen of verkeerde voorvoegsels).
2. Voeg bij invoervalidatie altijd ankers (`^` en `$`) toe, anders keurt het patroon ook tekst goed waarin het patroon slechts gedeeltelijk voorkomt.

---
id: powershell-logging-transcript-functies
title: Logging in PowerShell: Start-Transcript en eigen logfuncties
category: automatisering
subcategory: PowerShell
description: Scriptuitvoer en fouten gestructureerd vastleggen in PowerShell met Start-Transcript en een herbruikbare Write-Log-functie, inclusief automatische logrotatie.
kind: script
platform: Windows 10/11, Windows Server, PowerShell 5.1 / 7+
difficulty: gemiddeld
tech: [PowerShell]
tags: [powershell, logging, logbestand, Start-Transcript, Stop-Transcript, Write-Log, Add-Content, Out-File, Write-Verbose, Write-Warning, Write-Error, Event Log, CmdletBinding, audit, geplande taak, script logging, logrotatie]
wp: [B1-K2-W2, B1-K3-W1, P2-K1-W2]
related: [powershell-foutafhandeling-try-catch, powershell-service-controle, geplande-taak-powershell, event-viewer-get-winevent-wevtutil, logs-verzamelen-interpreteren]
status: official
errorcodes: []
source: Microsoft Learn - Start-Transcript | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.host/start-transcript | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - about_Output_Streams | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_output_streams | official | niet live gecontroleerd (2026-12)
---
## Doel

Een script dat 's nachts via Task Scheduler draait heeft geen beheerder achter het scherm. Als het script faalt (of juist slaagt), moet je achteraf kunnen zien wanneer het liep, welke stappen zijn uitgevoerd en welke fout precies optrad. Met goede logging bouw je een betrouwbare audittrail op voor beheer en troubleshooting.

## Vergelijking van logging-methoden

| Methode | Voordeel | Nadeel | Beste toepassing |
| --- | --- | --- | --- |
| **`Start-Transcript`** | Snel in te bouwen; legt alle console-uitvoer, fouten en metadata vast | Bevat extra header/footer; geen eigen logniveaus per regel | Ad-hoc beheeracties en snelle scriptlogging |
| **Eigen `Write-Log`-functie** | Strak formaat met tijdstempel en niveau (`INFO`/`WARN`/`ERROR`), makkelijk doorzoekbaar | Je moet zelf aanroepen plaatsen waar je wilt loggen | Productiescripts en geplande taken |
| **Windows Event Log** | Centraal uitleesbaar via Event Viewer, `Get-WinEvent` en SIEM | Registreren van een nieuwe event source vereist adminrechten | Monitoring-koppelingen op servers |

## Methode 1: Volledige sessie vastleggen met `Start-Transcript`

Zet `Stop-Transcript` altijd in een `finally`-blok, zodat het logbestand ook netjes wordt afgesloten en vrijgegeven als het script halverwege met een fout stopt.

```powershell change
$logMap = 'C:\Beheer\Logs'
if (-not (Test-Path -Path $logMap)) {
    New-Item -Path $logMap -ItemType Directory -Force | Out-Null
}

$datum   = Get-Date -Format 'yyyyMMdd-HHmmss'
$logPad  = Join-Path -Path $logMap -ChildPath "onderhoud-$datum.log"

Start-Transcript -Path $logPad -Append
try {
    Write-Output 'Start dagelijkse controle...'
    Get-Service -Name 'W32Time' -ErrorAction Stop | Select-Object Name, Status
    Write-Output 'Controle afgerond.'
}
catch {
    Write-Error "Fout tijdens onderhoud: $($_.Exception.Message)"
}
finally {
    Stop-Transcript
}
```

> [!WAARSCHUWING] `Start-Transcript` legt vrijwel alle schermuitvoer vast. Druk in scripts met een actief transcript nooit wachtwoorden, API-tokens of sleutels in platte tekst af op het scherm.

## Methode 2: Herbruikbare `Write-Log`-functie

Voor overzichtelijke, uniforme logbestanden schrijf je een kleine functie die elke regel voorziet van een ISO-tijdstempel, logniveau en duidelijke melding, en deze met UTF-8 wegschrijft via `Add-Content`.

```powershell change
function Write-Log {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)]
        [string]$Message,

        [ValidateSet('INFO', 'WARN', 'ERROR')]
        [string]$Level = 'INFO',

        [string]$Path = 'C:\Beheer\Logs\beheer.log'
    )

    $map = Split-Path -Path $Path -Parent
    if ($map -and -not (Test-Path -Path $map)) {
        New-Item -Path $map -ItemType Directory -Force | Out-Null
    }

    $tijd  = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    $regel = "[$tijd] [$Level] $Message"

    Add-Content -Path $Path -Value $regel -Encoding UTF8

    switch ($Level) {
        'WARN'  { Write-Warning $Message }
        'ERROR' { Write-Error $Message }
        default { Write-Verbose $Message }
    }
}

# Voorbeeldgebruik in een script (met -Verbose zichtbaar op het scherm)
Write-Log -Message 'Start back-upcontrole op SRV-FILE01' -Verbose
Write-Log -Message 'Schijf D: heeft minder dan 15% vrije ruimte' -Level WARN
```

## Logrotatie: oude logbestanden automatisch opruimen

Een geplande taak die dagelijks een nieuw logbestand aanmaakt, vult op den duur de schijf. Neem aan het einde van het script een opruimregel op die logbestanden ouder dan bijvoorbeeld 30 dagen verwijdert. Test eerst met `-WhatIf`:

```powershell safe
$logMap = 'C:\Beheer\Logs'
$grens  = (Get-Date).AddDays(-30)

Get-ChildItem -Path $logMap -Filter '*.log' -File |
    Where-Object { $_.LastWriteTime -lt $grens } |
    Remove-Item -WhatIf
```

Verwijder `-WhatIf` pas nadat je hebt geverifieerd dat alleen de bedoelde oude logbestanden worden geselecteerd:

```powershell danger
$logMap = 'C:\Beheer\Logs'
$grens  = (Get-Date).AddDays(-30)

Get-ChildItem -Path $logMap -Filter '*.log' -File |
    Where-Object { $_.LastWriteTime -lt $grens } |
    Remove-Item -Force
```

## Voorbeelduitvoer

Voorbeelduitvoer in `C:\Beheer\Logs\beheer.log` aangemaakt door `Write-Log`:

```text output
[2026-12-01 02:00:01] [INFO] Start back-upcontrole op SRV-FILE01
[2026-12-01 02:00:03] [WARN] Schijf D: heeft minder dan 15% vrije ruimte
[2026-12-01 02:00:05] [ERROR] Doelmap \\SRV-BAK01\Archief niet bereikbaar
```

## Veelvoorkomende fouten

- **`Stop-Transcript` ontbreekt in `finally`.** Als het script voortijdig stopt, blijft het transcript actief en is het logbestand soms vergrendeld totdat de PowerShell-sessie sluit.
- **Geen schrijfrechten voor het serviceaccount.** Een script werkt handmatig onder je eigen beheeraccount, maar faalt in Task Scheduler omdat het gebruikte serviceaccount geen schrijfrechten heeft op `C:\Beheer\Logs`.
- **Alleen `Write-Host` gebruiken.** `Write-Host` schrijft naar het scherm (Information stream) en is in een achtergrondtaak nergens meer terug te vinden als er geen transcript draait.
- **Geen logrotatie instellen.** Na maanden of jaren kunnen miljoenen logregels of duizenden losse bestanden de systeemschijf vullen.

## Controle achteraf

1. Voer het script uit (ook een keer via Task Scheduler onder het echte serviceaccount) en controleer of het logbestand daadwerkelijk is aangemaakt en gevuld.
2. Controleer of fouten uit een `catch`-blok leesbaar en met tijdstempel in de log terugkomen.
3. Controleer dat de logrotatie met `-WhatIf` alleen oude `.log`-bestanden in de juiste map raakt.
