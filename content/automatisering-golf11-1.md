---
id: auto-cmd-batchbestanden-variabelen-for-errorlevel
title: Batchbestanden (.bat en .cmd) schrijven: variabelen, FOR-lussen, ERRORLEVEL en setlocal
category: automatisering
subcategory: Windows-scripting
description: Hoe je klassieke batchscripts leest en schrijft, met variabelen, lussen, foutcodes en de valkuil van vertraagde expansie, en wanneer je beter naar PowerShell overstapt.
kind: script
platform: Windows 10/11, Windows Server, cmd.exe
difficulty: beginner
tech: [CMD, Windows]
tags: [batch, bat, cmd, errorlevel, for lus, setlocal, delayed expansion, loginscript, robocopy]
wp: [P2-K1-W2, B1-K2-W2]
status: general
source: Microsoft Learn - Windows commands | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/windows-commands | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Batchbestanden kom je nog tegen in loginscripts, geplande taken en installatiepakketten. Je moet ze kunnen lezen, repareren en klein houden.

## Basisbouwstenen

| Onderdeel | Betekenis |
|---|---|
| `set "NAAM=waarde"` | variabele zetten; de quotes voorkomen spaties aan het eind |
| `set /a TELLER+=1` | rekenen met gehele getallen |
| `%~1` | eerste argument zonder aanhalingstekens |
| `%~dp0` | map van het script, met afsluitende backslash |
| `setlocal` / `endlocal` | wijzigingen in variabelen blijven binnen het script |
| `exit /b 1` | script verlaten met foutcode, venster blijft open |

## FOR-lussen

In een script gebruik je `%%`, direct op de opdrachtregel een enkel `%`.

```text
for %%F in (C:\Logs\*.log) do echo %%~nxF
for /d %%D in (C:\Users\*) do echo %%D
for /l %%i in (1,1,5) do echo Poging %%i
for /f "tokens=1,2 delims=;" %%a in (servers.txt) do echo %%a heeft rol %%b
```

## Voorbeeld met foutafhandeling

```text
@echo off
setlocal
set "BRON=C:\Data"
set "DOEL=\\fs01\backup\%COMPUTERNAME%"

if not exist "%BRON%\" (
    echo Bronmap ontbreekt: %BRON%
    exit /b 1
)

robocopy "%BRON%" "%DOEL%" /E /R:2 /W:5 /LOG+:"%TEMP%\backup.log"
if errorlevel 8 (
    echo Kopieren mislukt, zie %TEMP%\backup.log
    exit /b 1
)
exit /b 0
```

`if errorlevel 8` betekent: foutcode 8 **of hoger**. Test daarom altijd van hoog naar laag. Bij robocopy zijn codes onder de 8 geen fout.

## Valkuil: vertraagde expansie

cmd vult `%VAR%` in zodra het een heel blok tussen haakjes inleest, dus vóór de lus draait. Gebruik dan `!VAR!`:

```text
setlocal EnableDelayedExpansion
set /a N=0
for %%F in (*.txt) do (
    set /a N+=1
    echo !N!: %%F
)
```

Let op: met vertraagde expansie verdwijnen uitroeptekens uit bestandsnamen en wachtwoorden.

## Wanneer naar PowerShell

Stap over zodra je objecten, JSON, REST-API's, Active Directory, nette foutafhandeling met `try/catch` of datumberekeningen nodig hebt. `%DATE%` hangt bijvoorbeeld af van de landinstellingen.

## Controle achteraf

Draai het script vanuit een geopend cmd-venster en controleer direct daarna `echo %ERRORLEVEL%`. Test ook de foutroute met een niet-bestaande bronmap, en test onder het account van de geplande taak: gekoppelde stationsletters ontbreken daar vaak.

---
id: auto-ps-out-gridview-winforms-beheertool-gui
title: Eenvoudige GUI voor beheerscripts met Out-GridView en WinForms in PowerShell
category: automatisering
subcategory: PowerShell
description: Een script voor collega's of de servicedesk bruikbaar maken met een selectielijst via Out-GridView -PassThru en een klein WinForms-invoervenster met invoercontrole.
kind: script
platform: Windows 10/11, Windows Server met Desktop Experience, PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell, Windows]
tags: [Out-GridView, PassThru, WinForms, GUI, selectielijst, invoervenster, invoercontrole, servicedesk]
wp: [P2-K1-W2, B1-K2-W2]
status: general
source: Microsoft Learn - Out-GridView | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/out-gridview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elke collega wil parameters typen. Met een selectielijst en een klein invoervenster maak je een script bruikbaar, zonder een echte applicatie te bouwen. Op Server Core werkt dit niet.

## Selecteren met Out-GridView

`-PassThru` geeft de geselecteerde rijen terug aan de pipeline. Wil je precies één keuze, gebruik dan `-OutputMode Single` in plaats van `-PassThru`.

```powershell change
$keuze = Get-Service |
    Where-Object { $_.StartType -eq 'Automatic' -and $_.Status -eq 'Stopped' } |
    Select-Object Name, DisplayName, Status |
    Out-GridView -Title 'Kies services om te starten' -PassThru

if (-not $keuze) { Write-Host 'Niets gekozen.'; return }
$keuze | ForEach-Object { Start-Service -Name $_.Name -WhatIf }
```

`-WhatIf` toont alleen wat er zou gebeuren. Haal het weg om echt te starten (als administrator).

## Invoervenster met controle

```powershell safe
Add-Type -AssemblyName System.Windows.Forms, System.Drawing

$form = [System.Windows.Forms.Form]@{ Text = 'Ticketnummer (INC + 6 cijfers)'
    Width = 360; Height = 150; StartPosition = 'CenterScreen' }
$box = [System.Windows.Forms.TextBox]@{ Left = 20; Top = 20; Width = 300 }
$ok = [System.Windows.Forms.Button]@{ Text = 'OK'; Left = 160; Top = 60 }
$stop = [System.Windows.Forms.Button]@{ Text = 'Annuleren'; Left = 245; Top = 60
    DialogResult = 'Cancel' }

$ok.Add_Click({
    if ($box.Text.Trim() -match '^INC\d{6}$') { $form.DialogResult = 'OK' }
    else { [void][System.Windows.Forms.MessageBox]::Show('Gebruik de vorm INC123456.') }
})
$form.Controls.AddRange(@($box, $ok, $stop))
$form.AcceptButton = $ok
$form.CancelButton = $stop

$ticket = $null
if ($form.ShowDialog() -eq 'OK') { $ticket = $box.Text.Trim() }
$form.Dispose()
if (-not $ticket) { return }
"Ticket: $ticket"
```

## Aandachtspunten

- Controleer invoer met een strikt patroon en plak invoer nooit in `Invoke-Expression`.
- Een venster is niets voor geplande taken: zonder aangemelde gebruiker ziet niemand het. Houd de logica in een functie met parameters, en de GUI als dunne laag erboven.
- Rechten komen van het account dat het script start; een knop voegt niets toe.
- Log wie wat koos, bijvoorbeeld met `Start-Transcript`.

## Controle achteraf

Test annuleren, het kruisje, lege en foute invoer: in al die gevallen mag er niets gewijzigd zijn. Controleer na een echte run met `Get-Service` of de gekozen services draaien.

---
id: auto-mail-vanuit-scripts-smtplib-msmtp-graph
title: E-mail versturen vanuit scripts: Python smtplib, msmtp en Microsoft Graph in plaats van Send-MailMessage
category: automatisering
subcategory: Integratie en meldingen
description: Betrouwbaar en veilig rapporten en meldingen mailen vanuit Bash, Python en PowerShell via een geauthenticeerde SMTP-relay of Graph, met TLS en zonder wachtwoorden in het script.
kind: script
platform: Linux, Windows, Microsoft 365
difficulty: gemiddeld
tech: [Python, Bash, PowerShell, Microsoft Graph]
tags: [e-mail, smtp, smtplib, msmtp, Microsoft Graph, Send-MailMessage, STARTTLS, relay, meldingen]
wp: [P2-K1-W2, B1-K3-W1]
status: general
source: Python Docs - smtplib | https://docs.python.org/3/library/smtplib.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Scripts sturen rapporten en alarmen per mail. Microsoft raadt `Send-MailMessage` af omdat het geen veilige verbinding kan garanderen. Kies een relay met TLS en authenticatie, of Graph.

## Python met smtplib

Geef `starttls` een context mee; anders wordt het certificaat niet gecontroleerd.

```python change
import os, smtplib, ssl
from email.message import EmailMessage

msg = EmailMessage()
msg["From"] = "meldingen@example.com"
msg["To"] = "beheer@example.com"
msg["Subject"] = "Back-up mislukt op srv01"
msg.set_content("Zie het logbestand.")

with smtplib.SMTP("smtp.example.com", 587, timeout=30) as s:
    s.starttls(context=ssl.create_default_context())
    s.login(os.environ["SMTP_USER"], os.environ["SMTP_PASS"])
    s.send_message(msg)
```

## Bash met msmtp

Op Debian/Ubuntu: `sudo apt install msmtp`. Zet in `~/.msmtprc` (rechten `chmod 600`):

```text
defaults
auth on
tls on
tls_starttls on
tls_trust_file /etc/ssl/certs/ca-certificates.crt

account relay
host smtp.example.com
port 587
from meldingen@example.com
user meldingen@example.com
passwordeval "cat ~/.config/msmtp/wachtwoord"

account default : relay
```

```bash change
printf 'To: beheer@example.com\nSubject: Test\n\nBericht van %s\n' "$(hostname)" |
  msmtp beheer@example.com
```

## PowerShell met Microsoft Graph

Gebruik een app-registratie met certificaat (module `Microsoft.Graph.Users.Actions`).

```powershell change
Connect-MgGraph -TenantId '<tenant-id>' -ClientId '<app-id>' -CertificateThumbprint '<thumbprint>'
$bericht = @{
    Message = @{
        Subject      = 'Rapport'
        Body         = @{ ContentType = 'Text'; Content = 'Klaar.' }
        ToRecipients = @(@{ EmailAddress = @{ Address = 'beheer@example.com' } })
    }
}
Send-MgUserMail -UserId 'meldingen@example.com' -BodyParameter $bericht
```

## Beveiliging

- De applicatiemachtiging `Mail.Send` in Entra ID geldt voor **alle** mailboxen. Beperk dit met RBAC for Applications in Exchange Online en ken dan niet ook de brede machtiging in Entra toe.
- Exchange Online faseert basisauthenticatie voor SMTP AUTH uit; controleer de actuele planning.
- Bewaar wachtwoorden in een secrets-voorziening of afgeschermd bestand, niet in de code of Git.
- Zet geen anonieme relay open voor een heel subnet.

## Controle achteraf

Controleer of het bericht aankomt en bekijk in de headers de SPF-, DKIM- en DMARC-resultaten. Test ook een fout wachtwoord: het script moet dan zichtbaar falen met een foutcode, niet stil doorgaan.

---
id: auto-ref-ansible-puppet-salt-chef-vergelijking
title: Configuratiebeheertools vergeleken: Ansible, Puppet, Salt en Chef (agentless versus agent-based, push versus pull)
category: automatisering
subcategory: Configuratiebeheer
description: Overzicht van de vier bekende configuratiebeheertools met hun architectuur, taal, sterke punten en wanneer je welke tegenkomt in de praktijk.
kind: reference
platform: Linux, Windows
difficulty: gemiddeld
tech: [Ansible, Puppet, Salt, Chef]
tags: [configuratiebeheer, Ansible, Puppet, Salt, Chef, agentless, push, pull, drift, idempotentie]
wp: [B1-K2-W1, P2-K1-W2]
status: general
source: Ansible Documentation | https://docs.ansible.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Alle vier de tools brengen systemen naar een beschreven gewenste toestand en doen niets als die al klopt (idempotentie). Ze verschillen vooral in hoe de configuratie op het systeem komt.

## Begrippen

- **Agentless**: geen eigen agent op het doelsysteem; de tool gebruikt SSH of WinRM.
- **Agent-based**: een dienst op elk systeem voert de configuratie uit.
- **Push**: een centrale machine start de uitvoering.
- **Pull**: het systeem haalt zelf periodiek zijn configuratie op.

## Vergelijking

| | Ansible | Puppet | Salt | Chef |
|---|---|---|---|---|
| Standaardmodel | agentless, push | agent, pull | master en minion, push | agent, pull |
| Taal | YAML met Jinja2 | eigen declaratieve taal | YAML met Jinja2 (SLS) | Ruby (recipes, cookbooks) |
| Centraal onderdeel | control node | Puppet Server | Salt master | Chef Infra Server |
| Poorten | 22, 5985/5986 | 8140 | 4505 en 4506 naar de master | 443 |
| Alternatieve vorm | `ansible-pull` | `puppet apply` | `salt-ssh` | lokale modus |

## Proefdraaien zonder wijzigen

```bash safe
ansible-playbook -i hosts.ini site.yml --check --diff
puppet agent --test --noop
salt 'web*' state.apply nginx test=True
chef-client --why-run
```

Een proefrun voorspelt niet alles: taken die van een eerdere wijziging afhangen kunnen afwijken.

## Wanneer kom je welke tegen?

- **Ansible**: veel gebruikt voor gemengde omgevingen, netwerkapparatuur en kleine tot middelgrote teams. Weinig opstartwerk.
- **Puppet**: grote, langer bestaande omgevingen waar drift continu hersteld moet worden. Naast de producten van Perforce bestaat de community-fork OpenVox.
- **Salt**: wanneer je snel opdrachten naar veel systemen tegelijk wilt sturen of op gebeurtenissen wilt reageren.
- **Chef**: omgevingen met ontwikkelaars die in Ruby werken; onderdeel van Progress.

## Keuzevragen

- Mag er een agent op de systemen? Zo niet, dan ligt Ansible voor de hand.
- Moet afwijking vanzelf worden teruggedraaid? Pull doet dat vanzelf; push alleen als je het inplant.
- Kunnen systemen de centrale server bereiken (NAT, DMZ), of andersom?
- Welke kennis heeft het team, en wat draait er al? Twee tools op dezelfde instellingen geeft conflicten.

## Controle achteraf

Draai de configuratie twee keer: de tweede run hoort geen wijzigingen te melden. Pas daarna bewust een beheerde instelling met de hand aan op een testsysteem en kijk of de volgende run die herstelt en in de rapportage meldt.
