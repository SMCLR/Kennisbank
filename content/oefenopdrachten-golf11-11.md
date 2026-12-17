---
id: oefen-appdb-sql-dbcc-checkdb
title: Oefenopdracht: De integriteit van een SQL Server-database controleren met DBCC CHECKDB
category: oefenopdrachten
subcategory: databases
description: Een integriteitscontrole wordt uitgevoerd en de uitvoer geïnterpreteerd.
kind: template
platform: Windows Server
difficulty: gemiddeld
tech: [SQL Server, T-SQL, sqlcmd]
tags: [oefenopdracht, oefening, dbcc, checkdb, integriteit, sql-server]
labs: [Windows Server-VM met SQL Server en een testdatabase OefenDB]
wp: [B1-K1-W2]
status: general
source: Microsoft | https://www.microsoft.com/sql-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je controleert of een SQL Server-database fysiek en logisch in orde is en leert de uitvoer van DBCC CHECKDB te lezen.

## De opdracht

> Waarschuwing: gebruik in deze opdracht nooit een REPAIR-optie. REPAIR_ALLOW_DATA_LOSS kan gegevens verwijderen en hoort alleen als laatste redmiddel bij een kapotte database zonder bruikbare back-up.

1. Open een opdrachtprompt of PowerShell op de server en maak verbinding: `sqlcmd -S localhost -E`.
2. Voer de controle uit op de testdatabase:

```text
DBCC CHECKDB (N'OefenDB') WITH NO_INFOMSGS, ALL_ERRORMSGS;
GO
```

3. Lees de uitvoer. Bij een gezonde database verschijnt er geen foutmelding. Haal de informatieve meldingen terug door NO_INFOMSGS weg te laten en zoek de regel met `CHECKDB found 0 allocation errors and 0 consistency errors`.
4. Voer een snellere controle uit en vergelijk de looptijd:

```text
DBCC CHECKDB (N'OefenDB') WITH PHYSICAL_ONLY;
GO
```

5. Vraag op wanneer de laatste geslaagde controle was:

```text
SELECT DATABASEPROPERTYEX(N'OefenDB', 'LastGoodCheckDbTime');
GO
```

6. Beschrijf in twee zinnen wat PHYSICAL_ONLY wel en niet controleert.

## Beoordelingscriteria

- De opdracht draait zonder REPAIR-optie.
- Je laat de regel zien met 0 allocation errors en 0 consistency errors.
- Je legt uit waarom je een volledige controle niet midden op de dag op een drukke productiedatabase start.
- Je benoemt wat je bij een foutmelding eerst doet: het resultaat bewaren en terugzetten uit een back-up overwegen, niet meteen repareren.

## Controle achteraf

Voer de query op LastGoodCheckDbTime opnieuw uit. De waarde moet de tijd van je zojuist uitgevoerde volledige controle tonen.
---
id: oefen-appdb-dbverbinding-testen
title: Oefenopdracht: Een databaseverbinding vanaf een applicatieserver stap voor stap testen
category: oefenopdrachten
subcategory: databases
description: Naamresolutie, poort, firewall en connectiestring worden systematisch gecontroleerd.
kind: template
platform: Windows Server
difficulty: gemiddeld
tech: [SQL Server, PowerShell, DNS, Windows Firewall]
tags: [oefenopdracht, oefening, verbinding, poort, firewall, connectiestring]
labs: [Twee Windows Server-VM's: appsrv01 en sql01 met SQL Server]
wp: [B1-K1-W3]
status: general
source: Microsoft | https://www.microsoft.com/sql-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een applicatie kan de database niet bereiken. Je zoekt de oorzaak laag voor laag, van naamresolutie tot inloggen, en legt vast waar het misgaat.

## De opdracht

Voer de stappen uit op appsrv01 en noteer bij elke stap het resultaat.

1. Naamresolutie: `Resolve-DnsName sql01`. Komt er geen IP-adres terug, dan ligt het probleem bij DNS.
2. Bereikbaarheid van de poort:

```powershell
Test-NetConnection -ComputerName sql01 -Port 1433
```

Kijk naar `TcpTestSucceeded`. Bij False controleer je op sql01 of de service draait en of de firewall poort 1433 toestaat.

3. Controleer op sql01 de firewallregels:

```powershell
Get-NetFirewallRule -Direction Inbound -Enabled True | Where-Object DisplayName -like "*SQL*"
```

4. Test het inloggen zelf met sqlcmd. Laat het wachtwoord door sqlcmd vragen in plaats van het in te typen:

```text
sqlcmd -S sql01,1433 -U appgebruiker
```

5. Vergelijk je bevindingen met de connectiestring van de applicatie. Controleer servernaam, poort, databasenaam en gebruiker:

```text
Server=sql01,1433;Database=OefenDB;User Id=appgebruiker;Password=<wachtwoord>;
```

6. Laat je docent op sql01 de firewallregel voor poort 1433 uitzetten. Herhaal stap 2 en beschrijf het verschil.

## Beoordelingscriteria

- Je test in vaste volgorde: naam, poort, firewall, inloggen, connectiestring.
- Je onderscheidt een timeout (poort geblokkeerd of service uit) van een inlogfout (poort bereikbaar, account of wachtwoord fout).
- Het wachtwoord staat nergens in je uitwerking als leesbare tekst.

## Controle achteraf

Zet de firewallregel terug en voer Test-NetConnection opnieuw uit. TcpTestSucceeded moet weer True zijn en sqlcmd moet een prompt geven.
---
id: oefen-auto-ps-invoke-command
title: Oefenopdracht: Een opdracht tegelijk op meerdere servers uitvoeren met Invoke-Command
category: oefenopdrachten
subcategory: powershell
description: Via PowerShell Remoting wordt dezelfde controle op meerdere servers uitgevoerd.
kind: template
platform: Windows Server
difficulty: gemiddeld
tech: [PowerShell, WinRM, Invoke-Command]
tags: [oefenopdracht, oefening, remoting, invoke-command, winrm, servers]
labs: [Een beheerwerkplek en twee Windows Server-VM's in hetzelfde domein]
wp: [B1-K2-W1]
status: general
source: Microsoft | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je voert dezelfde controle op meerdere servers uit met één commando, in plaats van op elke server apart in te loggen.

## De opdracht

Veronderstel dat de servers srv01 en srv02 heten en dat je een account met beheerrechten hebt.

1. Zet remoting aan op beide servers (eenmalig, in een PowerShell-venster als beheerder): `Enable-PSRemoting -Force`.
2. Test de verbinding vanaf je werkplek: `Test-WSMan srv01`.
3. Voer één opdracht uit op beide servers:

```powershell
Invoke-Command -ComputerName srv01, srv02 -ScriptBlock { Get-Service -Name Spooler }
```

4. Gebruik een scriptblok met meerdere regels en geef een lokale variabele mee met `$using:`:

```powershell
$schijf = "C:"
Invoke-Command -ComputerName srv01, srv02 -ScriptBlock {
    Get-PSDrive -Name ($using:schijf).TrimEnd(":") | Select-Object Name, Used, Free
}
```

5. Sorteer de resultaten per server met de eigenschap PSComputerName:

```powershell
Invoke-Command -ComputerName srv01, srv02 -ScriptBlock { Get-Date } | Sort-Object PSComputerName
```

6. Beperk het aantal gelijktijdige verbindingen met `-ThrottleLimit 2` en leg uit waarom dat bij tientallen servers nuttig is.
7. Zet een van de servers uit en voer stap 3 opnieuw uit. Beschrijf de foutmelding en hoe de andere server toch een resultaat geeft.

## Beoordelingscriteria

- De uitvoer toont per regel de servernaam via PSComputerName.
- Je gebruikt `$using:` en legt uit waarom een lokale variabele anders leeg is in het scriptblok.
- Je kunt het verschil benoemen tussen Invoke-Command en Enter-PSSession.

## Controle achteraf

Voer stap 3 uit met beide servers aan. Beide moeten een regel met de status van de Spooler-service teruggeven.
---
id: oefen-auto-ps-register
title: Oefenopdracht: Registerwaarden lezen, aanmaken en terugzetten met PowerShell
category: oefenopdrachten
subcategory: powershell
description: Een registerwaarde wordt geback-upt, gewijzigd en weer hersteld.
kind: template
platform: Windows
difficulty: gemiddeld
tech: [PowerShell, Windows-register, reg.exe]
tags: [oefenopdracht, oefening, register, registry, backup, herstel]
labs: [Windows 11-VM met een snapshot]
wp: [B1-K1-W2]
status: general
source: Microsoft | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert het register met PowerShell te lezen en te wijzigen, en maakt altijd eerst een back-up zodat je de wijziging kunt terugdraaien.

## De opdracht

> Waarschuwing: een foutieve wijziging in het register kan Windows laten haperen. Werk alleen in de sleutel van deze opdracht onder HKCU, en maak eerst een snapshot van de VM.

1. Maak een eigen sleutel en lees hem:

```powershell
New-Item -Path "HKCU:\Software\OefenApp" -Force
Get-ItemProperty -Path "HKCU:\Software\OefenApp"
```

2. Maak een waarde aan:

```powershell
New-ItemProperty -Path "HKCU:\Software\OefenApp" -Name "Omgeving" -PropertyType String -Value "test"
```

3. Maak een back-up van de sleutel:

```powershell
New-Item -ItemType Directory -Path C:\Temp -Force
reg export "HKCU\Software\OefenApp" C:\Temp\oefenapp.reg /y
```

4. Wijzig de waarde: `Set-ItemProperty -Path "HKCU:\Software\OefenApp" -Name "Omgeving" -Value "productie"`.
5. Controleer de nieuwe waarde met `(Get-ItemProperty "HKCU:\Software\OefenApp").Omgeving`.
6. Zet de oude toestand terug uit de back-up:

```powershell
reg import C:\Temp\oefenapp.reg
```

7. Verwijder de waarde met `Remove-ItemProperty -Path "HKCU:\Software\OefenApp" -Name "Omgeving"` en importeer de back-up nogmaals om te zien dat de waarde terugkomt.

## Beoordelingscriteria

- De back-up bestaat voordat de waarde wordt gewijzigd.
- Na stap 6 staat Omgeving weer op test.
- Je legt het verschil uit tussen een sleutel (New-Item) en een waarde (New-ItemProperty).
- Je noemt het verschil tussen HKCU en HKLM.

## Controle achteraf

Verwijder de oefensleutel met `Remove-Item -Path "HKCU:\Software\OefenApp" -Recurse` en controleer met `Test-Path "HKCU:\Software\OefenApp"` dat het resultaat False is.
---
id: oefen-auto-ps-module
title: Oefenopdracht: Eigen functies bundelen in een PowerShell-module en importeren
category: oefenopdrachten
subcategory: powershell
description: Losse functies worden een module met manifest die met Import-Module laadt.
kind: template
platform: Windows
difficulty: gemiddeld
tech: [PowerShell, Modules]
tags: [oefenopdracht, oefening, module, psm1, manifest, import-module]
labs: [Windows 11 of Windows Server-VM met PowerShell]
wp: [B1-K2-W2]
status: general
source: Microsoft | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je maakt van een los script met functies een module met een manifest, zodat je de functies op elke sessie met Import-Module beschikbaar hebt.

## De opdracht

1. Bekijk waar PowerShell modules zoekt: `$env:PSModulePath -split ";"`. Kies de map onder je eigen profiel, bijvoorbeeld `$HOME\Documents\WindowsPowerShell\Modules` voor Windows PowerShell 5.1.
2. Maak een map met dezelfde naam als de module: `OefenTools`.
3. Maak daarin het bestand OefenTools.psm1 met twee functies:

```powershell
function Get-Schijfruimte {
    Get-PSDrive -PSProvider FileSystem | Select-Object Name, Used, Free
}

function Get-Tijdstempel {
    Get-Date -Format "yyyy-MM-dd HH:mm:ss"
}

Export-ModuleMember -Function Get-Schijfruimte, Get-Tijdstempel
```

4. Maak het manifest in dezelfde map:

```powershell
New-ModuleManifest -Path .\OefenTools.psd1 -RootModule OefenTools.psm1 -ModuleVersion 1.0.0 -Author "Student" -FunctionsToExport Get-Schijfruimte, Get-Tijdstempel
```

5. Controleer het manifest met `Test-ModuleManifest .\OefenTools.psd1`.
6. Laad en gebruik de module in een nieuwe sessie:

```powershell
Import-Module OefenTools
Get-Command -Module OefenTools
Get-Schijfruimte
```

7. Pas een functie aan, laad opnieuw met `Import-Module OefenTools -Force` en controleer het effect.

## Beoordelingscriteria

- Mapnaam, psm1 en psd1 hebben dezelfde naam.
- Get-Command toont precies de twee geëxporteerde functies.
- Je legt uit waarom Export-ModuleMember en FunctionsToExport helpen om interne hulpfuncties verborgen te houden.
- Je legt uit waarom -Force nodig is na een wijziging.

## Controle achteraf

Open een nieuw PowerShell-venster en voer `Get-Module -ListAvailable OefenTools` uit. De module moet met versie 1.0.0 verschijnen.
---
id: oefen-auto-ps-scriptondertekening
title: Oefenopdracht: De execution policy controleren en een script ondertekenen met een testcertificaat
category: oefenopdrachten
subcategory: powershell
description: Een script wordt ondertekend en het gedrag onder AllSigned getest.
kind: template
platform: Windows
difficulty: gevorderd
tech: [PowerShell, Execution policy, Authenticode]
tags: [oefenopdracht, oefening, execution-policy, allsigned, certificaat, ondertekenen]
labs: [Windows 11-VM met een snapshot]
wp: [B1-K3-W1]
status: general
source: Microsoft | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je bekijkt de execution policy, ondertekent een script met een zelfgemaakt testcertificaat en test hoe PowerShell zich gedraagt onder de policy AllSigned.

## De opdracht

> Waarschuwing: een zelfondertekend certificaat dat je als vertrouwd instelt is alleen voor deze test-VM bedoeld. Gebruik het nooit in productie en verwijder het na de opdracht.

1. Bekijk de huidige instellingen: `Get-ExecutionPolicy -List`. Noteer de waarde voor CurrentUser.
2. Maak een testscript: `Set-Content -Path .\hallo.ps1 -Value 'Write-Output "Hallo"'`.
3. Maak een codeondertekeningscertificaat:

```powershell
$cert = New-SelfSignedCertificate -Type CodeSigningCert -Subject "CN=Oefen Codesigning" -CertStoreLocation Cert:\CurrentUser\My
```

4. Onderteken het script en controleer de status:

```powershell
Set-AuthenticodeSignature -FilePath .\hallo.ps1 -Certificate $cert
Get-AuthenticodeSignature .\hallo.ps1
```

De status is nog UnknownError of NotTrusted, want niemand vertrouwt dit certificaat.

5. Vertrouw het testcertificaat voor je eigen gebruiker:

```powershell
Export-Certificate -Cert $cert -FilePath .\oefen.cer
Import-Certificate -FilePath .\oefen.cer -CertStoreLocation Cert:\CurrentUser\Root
Import-Certificate -FilePath .\oefen.cer -CertStoreLocation Cert:\CurrentUser\TrustedPublisher
```

6. Zet de policy strenger en voer het script uit:

```powershell
Set-ExecutionPolicy AllSigned -Scope CurrentUser
.\hallo.ps1
```

7. Wijzig één teken in hallo.ps1 en voer het opnieuw uit. De handtekening is dan ongeldig (HashMismatch) en PowerShell weigert het script.

## Beoordelingscriteria

- Je legt uit dat de execution policy een veiligheidsstop voor vergissingen is en geen beveiligingsgrens tegen kwaadwillenden.
- Je laat het verschil zien tussen een geldig ondertekend en een gewijzigd script.
- Je zet de policy en het certificaat aan het eind terug.

## Controle achteraf

Zet de policy terug met `Set-ExecutionPolicy <oorspronkelijke waarde> -Scope CurrentUser`. Verwijder het testcertificaat uit My, Root en TrustedPublisher via `certmgr.msc` en controleer met `Get-ExecutionPolicy -List`.
---
id: oefen-auto-python-venv
title: Oefenopdracht: Een Python virtuele omgeving maken en afhankelijkheden vastleggen
category: oefenopdrachten
subcategory: scripting
description: Een venv wordt aangemaakt en pakketten worden vastgelegd in requirements.txt.
kind: template
platform: Windows en Linux
difficulty: beginner
tech: [Python, venv, pip]
tags: [oefenopdracht, oefening, python, venv, pip, requirements]
labs: [VM of werkplek met Python 3 en internettoegang]
wp: [B1-K2-W1]
status: general
source: Python Software Foundation | https://www.python.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je maakt een eigen Python-omgeving per project, zodat pakketten elkaar niet storen, en legt de afhankelijkheden vast zodat een ander dezelfde omgeving kan bouwen.

## De opdracht

1. Maak een projectmap en een virtuele omgeving:

```bash
mkdir oefenproject
cd oefenproject
python3 -m venv .venv
```

Op Windows gebruik je `python -m venv .venv`.

2. Activeer de omgeving. Op Linux: `source .venv/bin/activate`. In PowerShell op Windows: `.venv\Scripts\Activate.ps1`. De prompt toont nu (.venv).
3. Controleer dat je de omgeving gebruikt: `python -c "import sys; print(sys.prefix)"`. Het pad hoort in .venv te liggen.
4. Installeer een pakket: `pip install requests`.
5. Bekijk wat er staat: `pip list`.
6. Leg de versies vast:

```bash
pip freeze > requirements.txt
```

7. Verlaat de omgeving met `deactivate`, verwijder de map .venv en bouw hem opnieuw op vanuit het bestand:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

8. Voeg .venv toe aan een bestand .gitignore. Leg uit waarom je requirements.txt wel deelt en de map .venv niet.

## Beoordelingscriteria

- requirements.txt bevat requests met een versienummer en de bijbehorende afhankelijkheden.
- Na de herbouw geeft `pip list` dezelfde pakketten als eerst.
- Je legt uit waarom je pakketten niet met sudo pip in het systeem-Python installeert.

## Controle achteraf

Voer `pip freeze` uit in de herbouwde omgeving en vergelijk de uitvoer met requirements.txt. Beide lijsten moeten gelijk zijn.
---
id: oefen-auto-ansible-inventaris-adhoc
title: Oefenopdracht: Een Ansible-inventaris opstellen en ad-hoc commando's uitvoeren op groepen hosts
category: oefenopdrachten
subcategory: configuratiebeheer
description: Hosts worden in groepen ingedeeld en met ad-hoc commando's bevraagd.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Ansible, SSH, Linux]
tags: [oefenopdracht, oefening, ansible, inventaris, ad-hoc, groepen]
labs: [Een beheerhost met Ansible en twee Linux-VM's die via SSH met sleutels bereikbaar zijn]
wp: [B1-K2-W2]
status: general
source: Ansible | https://www.ansible.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je beschrijft servers in een inventaris, deelt ze in groepen in en voert zonder playbook snelle controles uit met ad-hoc commando's.

## De opdracht

Veronderstel dat web01 en db01 bereikbaar zijn onder die namen, en dat je met een SSH-sleutel als gebruiker beheer kunt inloggen.

1. Maak in een projectmap het bestand inventory.ini:

```text
[webservers]
web01

[dbservers]
db01

[alleservers:children]
webservers
dbservers

[alleservers:vars]
ansible_user=beheer
```

2. Bekijk hoe Ansible de inventaris leest:

```bash
ansible-inventory -i inventory.ini --graph
ansible-inventory -i inventory.ini --list
```

3. Test de verbinding met alle hosts:

```bash
ansible alleservers -i inventory.ini -m ansible.builtin.ping
```

4. Voer een commando uit op één groep:

```bash
ansible webservers -i inventory.ini -m ansible.builtin.command -a "uptime"
```

5. Haal feiten op over de dbservers:

```bash
ansible dbservers -i inventory.ini -m ansible.builtin.setup -a "filter=ansible_distribution*"
```

6. Beperk een opdracht tot één host met `--limit db01` en toon het schijfgebruik met `-a "df -h"`.
7. Voeg een derde host toe aan de groep webservers en herhaal stap 3.

## Beoordelingscriteria

- De graph toont de groepen webservers en dbservers onder alleservers.
- Ping geeft op elke host `pong` terug.
- Je legt uit waarom het commando-module geen shellfuncties zoals pijpen ondersteunt en wanneer je ansible.builtin.shell gebruikt.
- Je legt uit wat het verschil is tussen een ad-hoc commando en een playbook.

## Controle achteraf

Voer `ansible-inventory -i inventory.ini --graph` opnieuw uit. De nieuwe host moet onder webservers staan en moet op ping antwoorden.
---
id: oefen-auto-git-branch-pullrequest
title: Oefenopdracht: Een feature-branch maken, pushen en via een pull request samenvoegen
category: oefenopdrachten
subcategory: versiebeheer
description: Een wijziging doorloopt de branch-, push- en reviewstap in een remote repository.
kind: template
platform: Windows en Linux
difficulty: beginner
tech: [Git, GitHub]
tags: [oefenopdracht, oefening, git, branch, pull-request, review]
labs: [Een testrepository op GitHub of GitLab en Git op de werkplek]
wp: [B1-K2-W1]
status: general
source: Git | https://git-scm.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je werkt zoals in een team: nooit rechtstreeks op de hoofdbranch, maar op een eigen branch die na review wordt samengevoegd.

## De opdracht

1. Clone de testrepository en controleer de status:

```bash
git clone <url-van-de-repository>
cd <mapnaam>
git status
```

2. Maak een branch en schakel erheen over:

```bash
git switch -c feature/readme-aanvulling
```

3. Pas het bestand README.md aan, bijvoorbeeld met een regel over de installatie.
4. Leg de wijziging vast:

```bash
git add README.md
git commit -m "README aangevuld met installatie-instructie"
```

5. Push de branch naar de remote en stel de upstream in:

```bash
git push -u origin feature/readme-aanvulling
```

6. Open in de webinterface een pull request (bij GitLab heet dit een merge request) van je branch naar main. Schrijf een korte beschrijving.
7. Laat een medestudent het verschil bekijken en een opmerking plaatsen. Verwerk de opmerking in een tweede commit en push opnieuw. De pull request werkt zichzelf bij.
8. Voeg de pull request samen via de webinterface en ruim daarna lokaal op:

```bash
git switch main
git pull
git branch -d feature/readme-aanvulling
```

## Beoordelingscriteria

- Er is geen commit rechtstreeks op main gemaakt.
- De pull request toont de beschrijving, de reviewopmerking en twee commits.
- Je legt uit waarom je na het samenvoegen eerst git pull uitvoert.

## Controle achteraf

Voer `git log --oneline -5` uit op main. De wijziging uit je branch moet erin staan, en `git branch` mag de feature-branch niet meer tonen.
---
id: oefen-auto-systemd-timer
title: Oefenopdracht: Een geplande taak maken met een systemd-timer
category: oefenopdrachten
subcategory: planning
description: Een service- en timer-unit worden gemaakt en met list-timers gecontroleerd.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [systemd, Linux, journalctl]
tags: [oefenopdracht, oefening, systemd, timer, planning, journalctl]
labs: [Linux-VM met systemd (bijvoorbeeld Ubuntu Server of Debian) en sudo-rechten]
wp: [B1-K2-W2]
status: general
source: systemd | https://systemd.io/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je plant een taak met een systemd-timer in plaats van cron en leert de status en de uitvoer ervan controleren.

## De opdracht

1. Maak het script /usr/local/bin/oefen.sh:

```bash
sudo tee /usr/local/bin/oefen.sh > /dev/null <<'SCRIPT'
#!/bin/bash
echo "Oefentaak uitgevoerd op $(date)" >> /var/tmp/oefen.log
SCRIPT
sudo chmod +x /usr/local/bin/oefen.sh
```

2. Maak de service-unit /etc/systemd/system/oefen.service:

```text
[Unit]
Description=Oefentaak

[Service]
Type=oneshot
ExecStart=/usr/local/bin/oefen.sh
```

3. Maak de timer-unit /etc/systemd/system/oefen.timer met dezelfde naam:

```text
[Unit]
Description=Oefentaak elke 5 minuten

[Timer]
OnCalendar=*:0/5
Persistent=true

[Install]
WantedBy=timers.target
```

4. Controleer de tijdsaanduiding en de unit, en activeer de timer:

```bash
systemd-analyze calendar "*:0/5"
sudo systemctl daemon-reload
sudo systemctl enable --now oefen.timer
```

5. Bekijk wanneer de timer volgende keer afgaat: `systemctl list-timers --all`.
6. Wacht tot de taak gelopen heeft en lees de uitvoer:

```bash
cat /var/tmp/oefen.log
journalctl -u oefen.service
```

7. Start de service handmatig met `sudo systemctl start oefen.service` en controleer dat er een regel bij komt.

## Beoordelingscriteria

- De timer staat in list-timers met een volgende uitvoertijd.
- Het logbestand bevat meerdere regels met tijdstippen.
- Je legt uit wat Persistent=true doet als de VM op het geplande moment uit stond.
- Je noemt een voordeel van een timer boven cron, zoals logging in het journal.

## Controle achteraf

Stop de oefening met `sudo systemctl disable --now oefen.timer`. Controleer met `systemctl list-timers` dat de timer verdwenen is.
