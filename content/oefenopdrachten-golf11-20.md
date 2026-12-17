---
id: oefenopdracht-linux-eigen-systemd-service
title: Oefenopdracht: Een eigen script als systemd-service laten draaien met automatische herstart
category: oefenopdrachten
subcategory: linux
description: Schrijf een unit-bestand voor een script, schakel het in en test het herstartgedrag na een crash.
kind: template
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, Bash, journalctl]
tags: [oefenopdracht, systemd, service, restart, unit, journalctl]
wp: [B1-K1-W2]
status: general
source: systemd | https://systemd.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een eigen script als systemd-service te beheren en aan te tonen dat systemd het proces na een crash opnieuw start.

## Voorbereiding

Je hebt een Linux-VM met systemd en een account met sudo-rechten. Maak eerst een eenvoudig script dat blijft draaien.

```bash
sudo tee /usr/local/bin/heartbeat.sh > /dev/null <<'SCRIPT'
#!/bin/bash
while true; do
  echo "heartbeat $(date +%T)"
  sleep 5
done
SCRIPT
sudo chmod +x /usr/local/bin/heartbeat.sh
```

## Opdracht

1. Maak het unit-bestand `/etc/systemd/system/heartbeat.service` met de inhoud hieronder.
2. Laad de configuratie opnieuw in en start de service.
3. Schakel de service in zodat hij na een herstart van de machine opstart.
4. Bekijk de status en de logregels in het journal.
5. Beëindig het hoofdproces met een kill-signaal en controleer dat systemd het proces na vijf seconden opnieuw start.

```ini
[Unit]
Description=Heartbeat oefenscript

[Service]
ExecStart=/usr/local/bin/heartbeat.sh
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

## Voorbeeldcommando's

```bash change
sudo systemctl daemon-reload
sudo systemctl enable --now heartbeat.service
```

```bash safe
systemctl status heartbeat.service
journalctl -u heartbeat.service -n 10
systemctl show -p MainPID heartbeat.service
```

Gebruik het PID uit de laatste regel voor de crashtest.

```bash change
sudo kill -9 <PID>
```

## Opruimen

Verwijder de service als je klaar bent.

```bash danger
sudo systemctl disable --now heartbeat.service
sudo rm /etc/systemd/system/heartbeat.service /usr/local/bin/heartbeat.sh
sudo systemctl daemon-reload
```

## Controle achteraf

- `systemctl status` toont `active (running)` en `enabled`.
- Na de kill-opdracht heeft de service een nieuw PID en staat er in het journal een melding dat het proces is beëindigd en opnieuw gestart.
- Je kunt uitleggen waarom `daemon-reload` nodig is na het wijzigen van een unit-bestand.
- Je kunt het verschil noemen tussen `Restart=on-failure` en `Restart=always`.

---
id: oefenopdracht-linux-grep-regex-authlog
title: Oefenopdracht: Mislukte SSH-aanmeldingen uit een logbestand filteren met grep en reguliere expressies
category: oefenopdrachten
subcategory: linux
description: Bouw grep -E-patronen om IP-adressen en gebruikersnamen van mislukte aanmeldingen te vinden en te tellen.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [grep, sort, uniq]
tags: [oefenopdracht, grep, regex, ssh, logboek, authlog]
wp: [B1-K1-W2]
status: general
source: GNU grep | https://www.gnu.org/software/grep/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert met uitgebreide reguliere expressies relevante regels uit een logbestand te halen en de uitkomst samen te vatten.

## Voorbereiding

Werk met een oefenbestand, zodat je geen echt logboek nodig hebt. Maak `auth-oefen.log` aan.

```bash
cat > auth-oefen.log <<'LOG'
Dec 15 09:01:11 srv01 sshd[1201]: Failed password for root from 203.0.113.5 port 40122 ssh2
Dec 15 09:01:15 srv01 sshd[1203]: Failed password for invalid user admin from 203.0.113.5 port 40130 ssh2
Dec 15 09:02:02 srv01 sshd[1210]: Accepted password for jan from 198.51.100.7 port 51000 ssh2
Dec 15 09:03:40 srv01 sshd[1222]: Failed password for invalid user test from 192.0.2.44 port 33210 ssh2
Dec 15 09:04:01 srv01 sshd[1230]: Failed password for jan from 198.51.100.7 port 51022 ssh2
LOG
```

## Opdracht

1. Toon alleen de regels met een mislukte aanmelding.
2. Toon alleen de IP-adressen uit die regels met `-o`.
3. Tel per IP-adres hoe vaak het voorkomt, met de meest actieve bovenaan.
4. Haal de gebruikersnamen op, ook als de regel `invalid user` bevat.
5. Pas het patroon aan zodat alleen pogingen met een ongeldige gebruiker overblijven.

## Voorbeeldcommando's

```bash safe
grep 'Failed password' auth-oefen.log
grep 'Failed password' auth-oefen.log | grep -oE '([0-9]{1,3}\.){3}[0-9]{1,3}'
grep 'Failed password' auth-oefen.log | grep -oE '([0-9]{1,3}\.){3}[0-9]{1,3}' | sort | uniq -c | sort -rn
grep -E 'Failed password for (invalid user )?[^ ]+ from' auth-oefen.log
grep -c 'invalid user' auth-oefen.log
```

Op Debian en Ubuntu staat het echte logboek in `/var/log/auth.log`. Op andere distributies staat het in het journal, dat je met `journalctl -u ssh` of `journalctl -u sshd` leest, afhankelijk van de servicenaam.

## Controle achteraf

- Stap 3 toont 203.0.113.5 met 2 pogingen, daarna 192.0.2.44 en 198.51.100.7 met elk 1.
- Het laatste grep-commando geeft 2 (admin en test) en je kunt verklaren waarom dat minder is dan het totaal aantal mislukte pogingen (4).
- Je kunt uitleggen wat `-E`, `-o` en `-c` doen.
- Je kunt uitleggen waarom `[0-9]{1,3}` ook ongeldige adressen als 999.1.1.1 zou toelaten.

---
id: oefenopdracht-windows-partitie-verkleinen-nieuw-volume
title: Oefenopdracht: Een partitie verkleinen en een nieuw volume aanmaken in Schijfbeheer
category: oefenopdrachten
subcategory: windows
description: Maak ruimte vrij op de systeemschijf en richt daarop een extra volume met eigen stationsletter in.
kind: template
platform: Windows 10 en 11
difficulty: beginner
tech: [Schijfbeheer, PowerShell, NTFS]
tags: [oefenopdracht, schijfbeheer, partitie, volume, ntfs, stationsletter]
wp: [B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert vrije ruimte op een bestaande partitie los te maken en daar een nieuw volume van te maken zonder gegevens te verliezen.

## Voorbereiding

Gebruik een virtuele machine of testpc met minstens 10 GB vrije ruimte op station C: en een account met beheerdersrechten. Maak een momentopname van de VM voordat je begint.

## Opdracht

1. Open Schijfbeheer met `diskmgmt.msc` en noteer de huidige indeling van schijf 0.
2. Klik met rechts op C: en kies Volume verkleinen. Vul 5120 in (MB) en bevestig.
3. Controleer dat onder het systeemvolume 5 GB niet-toegewezen ruimte staat.
4. Klik met rechts op die ruimte, kies Nieuw eenvoudig volume en geef het stationsletter E: en label Data. Formatteer met NTFS.
5. Controleer het resultaat ook in PowerShell.

## Voorbeeldcommando's

```powershell safe
Get-Disk
Get-Partition -DiskNumber 0
Get-Volume -DriveLetter C,E
```

Past het verkleinen niet, bijvoorbeeld omdat er veel minder ruimte beschikbaar is dan je verwachtte, dan staan er onverplaatsbare bestanden aan het einde van de partitie. Het voorgestelde maximum in het venster is dan de grens.

## Opruimen

Verwijder het volume alleen als er geen gegevens op staan die je nodig hebt. Daarna kun je C: weer uitbreiden.

```powershell danger
Remove-Partition -DriveLetter E
Resize-Partition -DriveLetter C -Size (Get-PartitionSupportedSize -DriveLetter C).SizeMax
```

## Controle achteraf

- Schijfbeheer toont C: ongeveer 5 GB kleiner en een nieuw volume E: met label Data.
- `Get-Volume` toont bestandssysteem NTFS voor E:.
- Je kunt een bestand op E: aanmaken.
- Je kunt uitleggen waarom een volume verkleinen geen gegevens wist, maar formatteren dat wel doet.

---
id: oefenopdracht-windows-hosts-bestand-testsite
title: Oefenopdracht: Een testsite bereiken via het hosts-bestand en de DNS-cache legen
category: oefenopdrachten
subcategory: windows
description: Voeg een tijdelijke hostsvermelding toe, controleer de naamresolutie en verwijder de vermelding weer.
kind: template
platform: Windows 10 en 11
difficulty: beginner
tech: [hosts-bestand, ipconfig, ping]
tags: [oefenopdracht, hosts, dns, dns-cache, naamresolutie, ipconfig]
wp: [B1-K1-W3]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert dat Windows een naam eerst uit het hosts-bestand en de DNS-cache kan halen en dat je die bronnen kunt controleren en opschonen.

## Voorbereiding

Je hebt een testpc, een beheerdersaccount en het IP-adres van een testwebserver, bijvoorbeeld een VM in je labnetwerk. In deze opdracht heet die server `testsite.lab.local` en heeft hij adres 192.168.56.20. Pas dit aan naar jouw situatie.

## Opdracht

1. Controleer eerst dat de naam nog niet oplost.
2. Open Kladblok als beheerder en open `C:\Windows\System32\drivers\etc\hosts`.
3. Voeg onderaan een regel toe met het adres, een spatie en de naam. Sla op.
4. Test de naam met ping en open de site in een browser.
5. Bekijk de DNS-cache en leeg die.
6. Verwijder de hostsregel weer en controleer dat de naam niet meer oplost.

## Voorbeeldcommando's

```text
192.168.56.20 testsite.lab.local
```

```powershell safe
ping testsite.lab.local
ipconfig /displaydns
Get-Content C:\Windows\System32\drivers\etc\hosts
```

```powershell change
ipconfig /flushdns
```

Let op: `nslookup` vraagt rechtstreeks een DNS-server en negeert het hosts-bestand. Een mislukte `nslookup` bewijst dus niet dat het hosts-bestand niet werkt. Gebruik ping of de browser om de hostsregel te testen.

## Controle achteraf

- Ping toont het adres 192.168.56.20 voor de naam terwijl de regel aanwezig is.
- Na het verwijderen van de regel en `ipconfig /flushdns` meldt ping dat de host niet gevonden kan worden.
- Het hosts-bestand bevat weer alleen de oorspronkelijke opmerkingen.
- Je kunt uitleggen waarom bewerken als gewone gebruiker geen opslagrechten geeft en waarom malware dit bestand soms misbruikt.

---
id: oefenopdracht-windows-referentiebeheer-opschonen
title: Oefenopdracht: Verouderde opgeslagen wachtwoorden opschonen in Referentiebeheer
category: oefenopdrachten
subcategory: windows
description: Los herhaalde aanmeldproblemen naar shares op door verouderde referenties te verwijderen met Referentiebeheer en cmdkey.
kind: template
platform: Windows 10 en 11
difficulty: gemiddeld
tech: [Referentiebeheer, cmdkey, SMB]
tags: [oefenopdracht, referentiebeheer, cmdkey, wachtwoord, share, aanmelden]
wp: [B1-K3-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert dat Windows wachtwoorden voor netwerkshares onthoudt en dat een verouderde opgeslagen referentie een aanmelding kan blokkeren.

## Voorbereiding

Je hebt een testpc en een fileserver met een share, bijvoorbeeld `\\fs01\data`, en een testaccount `LAB\jan`. Het wachtwoord van dat account is na het opslaan gewijzigd, zodat de opgeslagen referentie niet meer klopt.

## Opdracht

1. Verbind met de share en vink Mijn referenties onthouden aan. Wijzig daarna het wachtwoord van het testaccount op de server.
2. Probeer opnieuw te verbinden en leg vast welke melding je krijgt.
3. Open Referentiebeheer via het Configuratiescherm (Referentiebeheer, Windows-referenties) of met het commando hieronder.
4. Zoek de vermelding voor `fs01` en bekijk de gebruikersnaam.
5. Verwijder de vermelding en verbind opnieuw met het nieuwe wachtwoord.
6. Doe stap 4 en 5 nog een keer met de opdrachtregel.

## Voorbeeldcommando's

```powershell safe
control /name Microsoft.CredentialManager
cmdkey /list
net use
```

```powershell change
cmdkey /delete:fs01
net use \\fs01\data /delete
net use \\fs01\data /user:LAB\jan <wachtwoord>
```

Met `cmdkey /add:fs01 /user:LAB\jan /pass:<wachtwoord>` sla je zelf een referentie op. Gebruik in oefeningen nooit een echt wachtwoord in een script of in je opdrachtgeschiedenis.

## Controle achteraf

- `cmdkey /list` toont de oude vermelding voor fs01 niet meer.
- De share opent met het nieuwe wachtwoord en `net use` toont een verbonden status.
- Je kunt uitleggen waarom een oude referentie bij elke poging opnieuw wordt gebruikt en op een domein-account kan leiden tot een vergrendeld account.
- Je kunt het verschil noemen tussen een Windows-referentie en een webreferentie.

---
id: oefenopdracht-windows-11-hardwarevereisten-controleren
title: Oefenopdracht: Nagaan of een pc voldoet aan de Windows 11-eisen voor TPM, Secure Boot en processor
category: oefenopdrachten
subcategory: windows
description: Controleer TPM-versie, Secure Boot-status en processor met tpm.msc, msinfo32 en PowerShell en schrijf een advies.
kind: template
platform: Windows 10 en 11
difficulty: gemiddeld
tech: [TPM, Secure Boot, msinfo32, PowerShell]
tags: [oefenopdracht, windows-11, tpm, secure-boot, uefi, hardwarevereisten]
wp: [B1-K1-W1]
status: general
source: Microsoft Windows 11 specificaties | https://www.microsoft.com/windows/windows-11-specifications | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert vaststellen of een bestaande pc geschikt is voor Windows 11 en je legt de uitkomst vast in een advies.

## Voorbereiding

Je hebt een pc met Windows 10 of 11 en een beheerdersaccount. Haal op de pagina van Microsoft de actuele eisen op. Globaal gaat het om een 64-bits processor met minstens twee kernen op 1 GHz, 4 GB geheugen, 64 GB opslag, UEFI met Secure Boot en TPM 2.0. Controleer de processor ook op de lijst met ondersteunde processors van Microsoft.

## Opdracht

1. Open `tpm.msc` en lees de specificatieversie en de status.
2. Open `msinfo32` en noteer BIOS-modus (UEFI of verouderd) en Secure Boot-status.
3. Verzamel dezelfde gegevens met PowerShell, als beheerder.
4. Noteer processormodel, aantal kernen, geheugen en schijfgrootte.
5. Schrijf een advies van maximaal vijf zinnen: geschikt, geschikt na een instelling in de firmware, of niet geschikt, met onderbouwing.

## Voorbeeldcommando's

```powershell safe
Get-Tpm
Get-CimInstance -Namespace root/cimv2/Security/MicrosoftTpm -ClassName Win32_Tpm | Select-Object SpecVersion
Confirm-SecureBootUEFI
Get-CimInstance Win32_Processor | Select-Object Name, NumberOfCores, MaxClockSpeed
Get-CimInstance Win32_ComputerSystem | Select-Object TotalPhysicalMemory
Get-Disk | Select-Object Number, Size, PartitionStyle
```

`Confirm-SecureBootUEFI` geeft een foutmelding als de pc in verouderde BIOS-modus draait. Dat is dan ook een bevinding voor je advies. Een schijf met de partitiestijl MBR wijst eveneens op verouderde BIOS-modus.

## Controle achteraf

- Je hebt van elke eis de gemeten waarde en de uitkomst genoteerd in een tabel.
- Het advies noemt per tekort wat er nodig is, bijvoorbeeld TPM inschakelen in de firmware.
- Je kunt uitleggen waarom MBR en UEFI-modus samenhangen.
- Je kunt aangeven waarom je de eisen bij Microsoft nakijkt in plaats van op een oude lijst te vertrouwen.

---
id: oefenopdracht-windows-robocopy-map-spiegelen
title: Oefenopdracht: Een map spiegelen met robocopy en het logbestand interpreteren
category: oefenopdrachten
subcategory: windows
description: Synchroniseer een map met /MIR, test eerst met /L en verklaar de samenvatting in het log.
kind: template
platform: Windows 10 en 11, Windows Server
difficulty: gemiddeld
tech: [robocopy, PowerShell]
tags: [oefenopdracht, robocopy, mirror, synchronisatie, logbestand, back-up]
wp: [B1-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows-server/administration/windows-commands/robocopy | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een map betrouwbaar te spiegelen en te begrijpen dat `/MIR` bestanden in de doelmap kan verwijderen.

## Voorbereiding

Maak de testmappen aan. Gebruik nooit een echte gegevensmap als doel.

```powershell
New-Item -ItemType Directory C:\Oefen\Bron, C:\Oefen\Doel, C:\Oefen\Logs
1..5 | ForEach-Object { Set-Content C:\Oefen\Bron\bestand$_.txt "inhoud $_" }
Set-Content C:\Oefen\Doel\overbodig.txt "alleen in het doel"
```

## Opdracht

1. Voer eerst een proefrun uit met `/L`, die alleen toont wat er zou gebeuren.
2. Lees het log en voorspel wat er met `overbodig.txt` gebeurt.
3. Voer de echte spiegeling uit.
4. Wijzig `bestand1.txt` in de bron, verwijder `bestand2.txt` en voer de spiegeling opnieuw uit.
5. Verklaar de samenvatting onderaan het logbestand.

## Voorbeeldcommando's

```powershell safe
robocopy C:\Oefen\Bron C:\Oefen\Doel /MIR /L /NP /LOG:C:\Oefen\Logs\proef.log
Get-Content C:\Oefen\Logs\proef.log
```

Waarschuwing: de volgende opdracht verwijdert in de doelmap alles wat in de bron niet bestaat. Controleer dus altijd eerst de proefrun.

```powershell danger
robocopy C:\Oefen\Bron C:\Oefen\Doel /MIR /R:2 /W:5 /NP /LOG:C:\Oefen\Logs\echt.log
```

## Samenvatting lezen

| Kolom | Betekenis |
|---|---|
| Copied | Bestanden die zijn gekopieerd |
| Skipped | Bestanden die al gelijk waren |
| Mismatch | Verschil in type, bijvoorbeeld map en bestand |
| FAILED | Mislukte kopieeropdrachten |
| Extras | Bestanden die alleen in het doel stonden (bij `/MIR` verwijderd) |

## Controle achteraf

- Na de eerste echte run is `overbodig.txt` verdwenen en staan er vijf bestanden in het doel.
- Na de tweede run toont het log 1 gekopieerd bestand en 1 extra (het verwijderde `bestand2.txt`).
- FAILED staat op 0 en de afsluitcode van robocopy (`$LASTEXITCODE`) is lager dan 8.
- Je kunt uitleggen waarom `/MIR` geen back-up is: een fout verwijderen in de bron verwijdert ook in het doel.

---
id: oefenopdracht-windows-icacls-rechten-opslaan-terugzetten
title: Oefenopdracht: NTFS-rechten opslaan en terugzetten met icacls
category: oefenopdrachten
subcategory: windows
description: Sla de rechten van een mappenstructuur op met icacls /save, wijzig ze en zet ze terug met /restore.
kind: template
platform: Windows 10 en 11, Windows Server
difficulty: gevorderd
tech: [icacls, NTFS, PowerShell]
tags: [oefenopdracht, icacls, ntfs, rechten, acl, herstel]
wp: [B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows-server/administration/windows-commands/icacls | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert de rechten van een mappenstructuur vast te leggen voordat je ze wijzigt, zodat je ze bij een fout kunt terugzetten.

## Voorbereiding

Open een PowerShell-venster als beheerder en maak een teststructuur op een NTFS-volume.

```powershell
New-Item -ItemType Directory C:\Oefen\Data\Project, C:\Oefen\Data\Archief
Set-Content C:\Oefen\Data\Project\plan.txt "plan"
```

## Opdracht

1. Bekijk de huidige rechten van de submappen.
2. Sla de rechten van alles onder `C:\Oefen\Data` op in een bestand buiten die map.
3. Wijzig de rechten van `Project`: schakel overerving uit en geef alleen Administrators volledige controle.
4. Controleer dat een gewone gebruiker `Project` niet meer kan openen.
5. Zet de opgeslagen rechten terug en controleer het resultaat.

## Voorbeeldcommando's

```powershell safe
icacls C:\Oefen\Data\Project
icacls C:\Oefen\Data\* /save C:\Oefen\rechten.txt /T /C
```

```powershell change
icacls C:\Oefen\Data\Project /inheritance:r
icacls C:\Oefen\Data\Project /grant "Administrators:(OI)(CI)F"
```

Herstel gebeurt op de map waarin de opgeslagen items stonden, dus op `Data`, niet op `Data\*`:

```powershell change
icacls C:\Oefen\Data /restore C:\Oefen\rechten.txt /C
```

Let op: `/save` met een jokerteken legt alleen de onderliggende items vast, niet de map `Data` zelf. Bewaar het bestand op een veilige plek, want het bevat beveiligingsgegevens van je mappen.

## Controle achteraf

- `icacls C:\Oefen\Data\Project` toont na het herstel dezelfde vermeldingen als in stap 1, inclusief de overgeërfde rechten.
- Het opgeslagen bestand is aanwezig en niet leeg.
- Je kunt uitleggen wat `(OI)(CI)` betekent: de rechten gelden voor onderliggende bestanden en mappen.
- Je kunt uitleggen waarom je eerst opslaat en dan pas wijzigt.

---
id: oefenopdracht-windows-wsl-installeren
title: Oefenopdracht: WSL installeren en bestanden uitwisselen tussen Windows en Linux
category: oefenopdrachten
subcategory: windows
description: Installeer een Linux-distributie via WSL en benader bestanden over en weer via /mnt/c en \\wsl$.
kind: template
platform: Windows 10 (recente versies) en Windows 11
difficulty: beginner
tech: [WSL, Ubuntu, PowerShell]
tags: [oefenopdracht, wsl, linux, ubuntu, bestanden, mnt]
wp: [B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows/wsl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert Linux naast Windows te draaien met WSL en bestanden tussen beide werelden uit te wisselen.

## Voorbereiding

Je hebt een pc met internettoegang, virtualisatie ingeschakeld in de firmware en een beheerdersaccount. Bij een eerste installatie is een herstart nodig.

## Opdracht

1. Bekijk welke distributies beschikbaar zijn en installeer Ubuntu.
2. Herstart indien gevraagd, start Ubuntu en maak een Linux-gebruiker aan.
3. Controleer in PowerShell de versie en status van de distributie.
4. Maak in Windows het bestand `C:\Oefen\uitwisseling.txt` en lees het in Linux via `/mnt/c`.
5. Maak in Linux een bestand in je homemap en open het in Windows Verkenner via `\\wsl$`.
6. Noteer in welk bestandssysteem je werkt het beste kunt blijven voor Linux-projecten.

## Voorbeeldcommando's

```powershell change
wsl --install -d Ubuntu
```

```powershell safe
wsl --list --online
wsl --list --verbose
```

```bash safe
cat /mnt/c/Oefen/uitwisseling.txt
echo "hallo vanuit Linux" > ~/linux.txt
explorer.exe .
```

In Verkenner open je `\\wsl$\Ubuntu\home\<gebruiker>`. De naam na `wsl$` is de naam van je distributie zoals `wsl --list` die toont. Nieuwere Windows-versies tonen hetzelfde ook onder `\\wsl.localhost`.

## Opruimen

Het onderstaande commando verwijdert de distributie met al haar gegevens. Maak eerst een kopie van wat je wilt houden.

```powershell danger
wsl --unregister Ubuntu
```

## Controle achteraf

- `wsl --list --verbose` toont Ubuntu met versie 2 en status Running of Stopped.
- Het Windows-bestand is leesbaar in Linux en het Linux-bestand is zichtbaar in Verkenner.
- Je kunt uitleggen waarom bestanden onder `/mnt/c` trager zijn dan bestanden in het Linux-bestandssysteem.

---
id: oefenopdracht-windows-ongewenst-ontwaken-powercfg
title: Oefenopdracht: De oorzaak van een laptop die vanzelf uit de slaapstand komt achterhalen met powercfg
category: oefenopdrachten
subcategory: windows
description: Gebruik powercfg /lastwake, /waketimers en /devicequery om het apparaat of de taak te vinden die de laptop wekt.
kind: template
platform: Windows 10 en 11
difficulty: gemiddeld
tech: [powercfg, Taakplanner, Apparaatbeheer]
tags: [oefenopdracht, powercfg, slaapstand, wake, energiebeheer, troubleshooting]
wp: [B1-K3-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows-hardware/design/device-experiences/powercfg-command-line-options | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert stap voor stap vaststellen waarom een laptop uit de slaapstand komt en die oorzaak gericht uitschakelen.

## Voorbereiding

Je hebt een laptop met Windows en een beheerdersaccount. Zet de laptop in slaapstand, laat hem zonder aanraking weer ontwaken en open daarna een opdrachtprompt of PowerShell als beheerder.

## Opdracht

1. Vraag op wat de laatste wake-up veroorzaakte.
2. Toon de actieve wektimers, bijvoorbeeld van geplande taken.
3. Toon alle apparaten die de computer mogen wekken.
4. Zoek in het systeemlogboek naar de bron van de laatste wake-up.
5. Kies op basis van de bevindingen een maatregel: wakeren door het apparaat verbieden of de taak aanpassen in Taakplanner.
6. Test opnieuw: laat de laptop 30 minuten in slaapstand liggen.

## Voorbeeldcommando's

```powershell safe
powercfg /lastwake
powercfg /waketimers
powercfg /devicequery wake_armed
Get-WinEvent -FilterHashtable @{LogName='System'; ProviderName='Microsoft-Windows-Power-Troubleshooter'} -MaxEvents 5 | Format-List TimeCreated, Message
```

Heb je een schuldig apparaat gevonden, bijvoorbeeld de netwerkkaart of een muis, dan schakel je het wakeren uit met onderstaand commando. Gebruik de naam precies zoals `wake_armed` die toont.

```powershell change
powercfg /devicedisablewake "<apparaatnaam>"
```

Vind je een geplande taak als oorzaak, open dan Taakplanner en schakel bij de voorwaarden van die taak de optie uit waarmee de computer wordt gewekt om de taak uit te voeren.

## Controle achteraf

- Je hebt de oorzaak gedocumenteerd met de uitvoer van `/lastwake` of het logboek.
- Na de aanpassing blijft de laptop in de slaapstand, of de oorzaak is aangetoond en vervangen door een andere.
- `powercfg /devicequery wake_armed` toont het aangepaste apparaat niet meer.
- Je kunt uitleggen waarom je het wakeren van een toetsenbord liever laat staan dan dat van een netwerkkaart.
