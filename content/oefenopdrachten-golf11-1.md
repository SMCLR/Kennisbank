---
id: oefen-appdb-docker-poort-publiceren
title: Oefenopdracht: Een webapplicatie in een Docker-container publiceren op een poort en testen
category: oefenopdrachten
subcategory: applicaties-databases
description: Start een webcontainer met een poortkoppeling en controleer de bereikbaarheid met een browser en curl.
kind: template
platform: Linux met Docker Engine
difficulty: beginner
tech: [Docker, Nginx, curl]
tags: [oefenopdracht, docker, container, poort, curl, webserver]
wp: [B1-K1-W2]
status: general
source: Docker documentatie | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een containerpoort koppelen aan een poort op de host en vaststellen dat de webapplicatie echt bereikbaar is.

## Voorbereiding

Je hebt een Linux-VM met Docker Engine en internettoegang om een image op te halen. Poort 8080 op de host moet vrij zijn.

## Opdracht

1. Start een Nginx-container op de achtergrond en koppel hostpoort 8080 aan containerpoort 80.
2. Controleer dat de container draait en welke poort is gekoppeld.
3. Test de website met curl vanaf de host.
4. Open de pagina in een browser op een andere machine in hetzelfde netwerk. Als dat niet lukt, zoek uit of een firewall op de host poort 8080 blokkeert.
5. Bekijk de logregels van het verzoek dat je net deed.

## Voorbeeldcommando's

```bash change
docker run -d --name web01 -p 8080:80 nginx:stable
```

```bash safe
docker ps --filter name=web01
docker port web01
curl -I http://localhost:8080
docker logs web01
```

Een statuscode `200 OK` in de kop betekent dat de koppeling werkt.

## Opruimen

Verwijder de testcontainer pas als je klaar bent. Het commando stopt de container en verwijdert hem.

```bash danger
docker rm -f web01
```

## Controle achteraf

- `docker port web01` toont `80/tcp -> 0.0.0.0:8080`.
- curl geeft status 200 en in `docker logs` staat je verzoek.
- Je kunt in een zin uitleggen wat het verschil is tussen de poort in de container en de poort op de host.
- Na het opruimen toont `docker ps -a` de container niet meer.

---
id: oefen-appdb-docker-volume-data
title: Oefenopdracht: Gegevens van een container bewaren met een Docker-volume
category: oefenopdrachten
subcategory: applicaties-databases
description: Koppel een volume aan een databasecontainer en toon aan dat de gegevens het verwijderen van de container overleven.
kind: template
platform: Linux met Docker Engine
difficulty: beginner
tech: [Docker, PostgreSQL]
tags: [oefenopdracht, docker, volume, postgresql, persistentie, container]
wp: [B1-K1-W2]
status: general
source: Docker documentatie | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert dat gegevens in een container verdwijnen met de container, tenzij ze in een volume staan. Je bewijst dat zelf met een testdatabase.

## Voorbereiding

Je hebt Docker Engine en toegang tot een image-bron. Gebruik een wegwerpwachtwoord voor de test en schrijf het nergens vast.

## Opdracht

1. Maak een volume met de naam `pgdata`.
2. Start een PostgreSQL-container die het volume koppelt aan de datamap.
3. Maak een tabel en voeg een rij toe.
4. Verwijder de container, maar niet het volume.
5. Start een nieuwe container met hetzelfde volume en controleer of de tabel er nog is.

## Voorbeeldcommando's

```bash change
docker volume create pgdata
docker run -d --name db01 -e POSTGRES_PASSWORD=<wachtwoord> -v pgdata:/var/lib/postgresql/data postgres:16
docker exec db01 psql -U postgres -c "CREATE TABLE klanten (id int, naam text);"
docker exec db01 psql -U postgres -c "INSERT INTO klanten VALUES (1, 'Jansen');"
```

Verwijder daarna alleen de container. Het volume blijft staan.

```bash danger
docker rm -f db01
```

Start een nieuwe container met hetzelfde volume en lees de tabel uit:

```bash change
docker run -d --name db02 -e POSTGRES_PASSWORD=<wachtwoord> -v pgdata:/var/lib/postgresql/data postgres:16
```

```bash safe
docker exec db02 psql -U postgres -c "SELECT * FROM klanten;"
docker volume ls
```

## Controle achteraf

- De rij met Jansen komt terug uit de nieuwe container.
- `docker volume ls` toont `pgdata`.
- Je kunt uitleggen waarom `docker volume rm pgdata` wel de gegevens wist.
- Je weet waar je de gegevens van een volume zou back-uppen.

---
id: oefen-appdb-nginx-reverse-proxy
title: Oefenopdracht: Nginx inrichten als reverse proxy voor een interne webapplicatie
category: oefenopdrachten
subcategory: applicaties-databases
description: Zet een proxy_pass-configuratie op, test de syntaxis en controleer de doorgestuurde verzoeken in de logs.
kind: template
platform: Linux met Nginx
difficulty: gemiddeld
tech: [Nginx, curl]
tags: [oefenopdracht, nginx, reverse-proxy, proxy-pass, logs, webserver]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Nginx documentatie | https://nginx.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je richt Nginx in als voorkant voor een applicatie die alleen op localhost luistert, en je controleert dat verzoeken daar echt aankomen.

## Voorbereiding

Op de VM draait Nginx en een testapplicatie op `127.0.0.1:8080`. Dat kan bijvoorbeeld de container uit een eerdere opdracht zijn.

## Opdracht

1. Maak een serverblok voor `app.contoso.local` dat verzoeken doorstuurt naar `http://127.0.0.1:8080`.
2. Geef de oorspronkelijke hostnaam en het client-IP mee in headers.
3. Test de syntaxis voordat je Nginx herlaadt.
4. Doe een verzoek met curl en kijk in het toegangslog.
5. Stop de applicatie en noteer welke foutcode Nginx dan teruggeeft.

## Voorbeeldconfiguratie

Zet dit in `/etc/nginx/conf.d/app.conf`:

```text
server {
    listen 80;
    server_name app.contoso.local;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

## Voorbeeldcommando's

```bash change
sudo nginx -t
sudo systemctl reload nginx
```

```bash safe
curl -I -H "Host: app.contoso.local" http://localhost/
sudo tail -n 5 /var/log/nginx/access.log
sudo tail -n 5 /var/log/nginx/error.log
```

## Controle achteraf

- `nginx -t` meldt dat de syntaxis in orde is.
- curl geeft de respons van de applicatie, niet de standaardpagina van Nginx.
- Een verzoek staat in `access.log`.
- Bij een gestopte applicatie geeft Nginx status 502 en staat er een connectiefout in `error.log`.

---
id: oefen-appdb-certificaat-verloop-openssl
title: Oefenopdracht: Verloopdatum en uitgever van een webcertificaat controleren met openssl
category: oefenopdrachten
subcategory: applicaties-databases
description: Lees met openssl s_client en x509 de geldigheid en keten van een certificaat uit en noteer de actie.
kind: template
platform: Linux of Windows met openssl
difficulty: beginner
tech: [OpenSSL, TLS]
tags: [oefenopdracht, openssl, certificaat, tls, verloopdatum, keten]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: OpenSSL documentatie | https://www.openssl.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert van een draaiende website vaststellen wie het certificaat heeft uitgegeven, tot wanneer het geldig is en welke keten de server aanbiedt.

## Voorbereiding

Kies een website van je eigen oefenomgeving, bijvoorbeeld `intranet.contoso.local`, of een website waarvan je de beheerder bent. Je hebt openssl en netwerktoegang tot poort 443 nodig.

## Opdracht

1. Haal het certificaat van de server op en toon onderwerp, uitgever en geldigheidsdata.
2. Controleer of het certificaat de komende 30 dagen verloopt.
3. Toon de volledige keten en tel hoeveel certificaten de server meestuurt.
4. Noteer in een tabel wat je vond en welke actie nodig is.

## Voorbeeldcommando's

```bash safe
openssl s_client -connect intranet.contoso.local:443 -servername intranet.contoso.local </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -dates
```

```bash safe
openssl s_client -connect intranet.contoso.local:443 -servername intranet.contoso.local </dev/null 2>/dev/null | openssl x509 -noout -checkend 2592000
```

De waarde 2592000 is 30 dagen in seconden. Het commando meldt dat het certificaat blijft gelden of dat het binnen die tijd verloopt.

```bash safe
openssl s_client -connect intranet.contoso.local:443 -servername intranet.contoso.local -showcerts </dev/null
```

## Voorbeeld van de notitie

| Onderdeel | Waarde | Actie |
| --- | --- | --- |
| Onderwerp | intranet.contoso.local | Geen |
| Uitgever | Interne CA | Controleer of clients de CA vertrouwen |
| Geldig tot | datum uit notAfter | Verlengen als er minder dan 30 dagen resteren |

## Controle achteraf

- Je hebt notBefore, notAfter, onderwerp en uitgever correct overgenomen.
- Je weet of het certificaat binnen 30 dagen verloopt.
- Je kunt het aantal certificaten in de keten noemen.
- Je actie staat met een uiterste datum in de notitie.

---
id: oefen-appdb-sql-agent-jobs
title: Oefenopdracht: SQL Server Agent-jobs en hun laatste uitvoering controleren
category: oefenopdrachten
subcategory: applicaties-databases
description: Inventariseer de Agent-jobs, hun planning en mislukte runs en verklaar een foutmelding uit de jobhistorie.
kind: template
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, SQL Server Agent, T-SQL]
tags: [oefenopdracht, sql-server, agent, jobs, msdb, jobhistorie]
wp: [B1-K1-W2, B1-K3-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert uit de msdb-database halen welke jobs er zijn, wanneer ze draaien en waarom een run is mislukt.

## Voorbereiding

Je hebt een SQL Server-instantie met een draaiende SQL Server Agent en een account met leesrechten op `msdb`. Maak desgewenst een testjob die bewust faalt, bijvoorbeeld met een stap die een niet-bestaande tabel leest.

## Opdracht

1. Maak een lijst van alle jobs met de status ingeschakeld of uitgeschakeld.
2. Koppel de planning aan elke job.
3. Zoek de mislukte runs op en noteer het tijdstip.
4. Lees de melding bij een mislukte run en leg in twee zinnen uit wat de oorzaak is.

## Voorbeeldquery's

```sql safe
SELECT j.name, j.enabled, s.name AS planning, s.enabled AS planning_actief
FROM msdb.dbo.sysjobs AS j
LEFT JOIN msdb.dbo.sysjobschedules AS js ON js.job_id = j.job_id
LEFT JOIN msdb.dbo.sysschedules AS s ON s.schedule_id = js.schedule_id
ORDER BY j.name;
```

```sql safe
SELECT j.name, h.step_id, h.run_date, h.run_time, h.message
FROM msdb.dbo.sysjobhistory AS h
JOIN msdb.dbo.sysjobs AS j ON j.job_id = h.job_id
WHERE h.run_status = 0
ORDER BY h.instance_id DESC;
```

De waarde `run_status = 0` staat voor mislukt, 1 voor geslaagd. Stap 0 is de samenvatting van de hele job, stap 1 en hoger zijn de afzonderlijke stappen.

## Controle achteraf

- Je lijst bevat alle jobs, ook de uitgeschakelde.
- Elke job heeft een planning of de notitie dat er geen planning is.
- Je hebt minstens een mislukte run gevonden met tijdstip en melding.
- Je verklaring noemt de stap waarin het misging, niet alleen de job.

---
id: oefen-appdb-sql-recovery-model
title: Oefenopdracht: Recovery model en transactielog van SQL Server-databases beoordelen
category: oefenopdrachten
subcategory: applicaties-databases
description: Vergelijk per database het recovery model met de loggrootte en adviseer over logback-ups.
kind: template
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, T-SQL]
tags: [oefenopdracht, sql-server, recovery-model, transactielog, logback-up, msdb]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je beoordeelt of het recovery model van een database past bij de back-upstrategie en of de transactielog onder controle is.

## Voorbereiding

Je hebt een SQL Server-instantie met meerdere gebruikersdatabases en leesrechten op `master` en `msdb`.

## Opdracht

1. Lees per database het recovery model en de reden waarom de log nog niet hergebruikt wordt.
2. Haal per database de grootte en het gebruikte deel van de log op.
3. Zoek per database het tijdstip van de laatste logback-up.
4. Maak een tabel met je advies per database.

## Voorbeeldquery's

```sql safe
SELECT name, recovery_model_desc, log_reuse_wait_desc
FROM sys.databases
ORDER BY name;
```

```sql safe
DBCC SQLPERF(LOGSPACE);
```

```sql safe
SELECT database_name, MAX(backup_finish_date) AS laatste_logbackup
FROM msdb.dbo.backupset
WHERE type = 'L'
GROUP BY database_name;
```

## Leeswijzer

| Situatie | Wat het betekent | Advies |
| --- | --- | --- |
| FULL, geen logback-up, grote log | De log groeit omdat hij niet wordt vrijgegeven | Logback-ups plannen |
| FULL, `log_reuse_wait_desc` is LOG_BACKUP | De log wacht op een logback-up | Back-up uitvoeren en frequentie bepalen |
| SIMPLE, kleine log | De log wordt automatisch hergebruikt | Geen herstel tot een tijdstip mogelijk, bevestig dat dit acceptabel is |

Een database die ontbreekt in de laatste query heeft nooit een logback-up gehad.

## Controle achteraf

- Je overzicht bevat alle gebruikersdatabases met model, loggrootte en laatste logback-up.
- Elke database in FULL zonder recente logback-up heeft een duidelijk advies.
- Je hebt de loggrootte niet verkleind of het model gewijzigd. Dit is een beoordeling.

---
id: oefen-appdb-pg-autovacuum
title: Oefenopdracht: Dode rijen en autovacuum-activiteit in PostgreSQL nakijken
category: oefenopdrachten
subcategory: applicaties-databases
description: Lees pg_stat_user_tables uit en bepaal welke tabellen onderhoud nodig hebben.
kind: template
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, psql]
tags: [oefenopdracht, postgresql, autovacuum, dode-rijen, onderhoud, psql]
wp: [B1-K1-W2, B1-K3-W2]
status: general
source: PostgreSQL documentatie | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert aan de statistieken zien welke tabellen veel dode rijen hebben en of autovacuum zijn werk doet.

## Voorbereiding

Je hebt psql en een account dat de statistieken van de database mag lezen. Gebruik een testdatabase met tabellen waarin regelmatig rijen worden gewijzigd of verwijderd.

## Opdracht

1. Controleer of autovacuum is ingeschakeld.
2. Toon de tien tabellen met de meeste dode rijen, het percentage dode rijen en het tijdstip van de laatste autovacuum.
3. Markeer tabellen met meer dan 20 procent dode rijen of zonder autovacuum-run.
4. Schrijf per gemarkeerde tabel een korte aanbeveling.

## Voorbeeldquery's

```sql safe
SHOW autovacuum;
```

```sql safe
SELECT relname,
       n_live_tup,
       n_dead_tup,
       round(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 1) AS pct_dood,
       last_autovacuum,
       last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;
```

Een lege waarde bij `last_autovacuum` betekent dat autovacuum sinds het laatst terugzetten van de statistieken niet op die tabel liep.

## Eventueel handmatig onderhoud

Dit wijzigt geen gegevens, maar belast de server. Doe het niet tijdens de piek.

```sql change
VACUUM (VERBOSE, ANALYZE) klanten;
```

## Controle achteraf

- Je hebt vastgesteld of autovacuum aan staat.
- De lijst bevat tien tabellen met een correct percentage dode rijen.
- Je aanbevelingen verwijzen naar cijfers uit de resultaten.
- Na een handmatige vacuum is `n_dead_tup` voor die tabel gedaald.

---
id: oefen-appdb-iis-apppool
title: Oefenopdracht: Een IIS-applicatiepool controleren, recyclen en de identiteit nagaan
category: oefenopdrachten
subcategory: applicaties-databases
description: Bekijk de status en instellingen van een applicatiepool en herstel een gestopte pool.
kind: template
platform: Windows Server met IIS
difficulty: gemiddeld
tech: [IIS, PowerShell, WebAdministration]
tags: [oefenopdracht, iis, applicatiepool, recycle, identiteit, powershell]
wp: [B1-K1-W2, B1-K3-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert de gezondheid van een applicatiepool beoordelen en een gestopte pool weer starten zonder de hele website te herstarten.

## Voorbereiding

Je hebt een Windows Server met IIS, de beheertools voor IIS en een PowerShell-venster als beheerder. Maak een testpool, bijvoorbeeld `TestPool`, met een testwebsite.

## Opdracht

1. Toon alle applicatiepools met hun status.
2. Lees van `TestPool` de .NET-versie en de identiteit waaronder de pool draait.
3. Stop de pool en bekijk wat de website nu doet.
4. Start de pool weer en laat hem recyclen.
5. Zoek in het systeemlogboek de meldingen van de Windows Process Activation Service (WAS).

## Voorbeeldcommando's

```powershell safe
Import-Module WebAdministration
Get-ChildItem IIS:\AppPools
Get-WebAppPoolState -Name TestPool
Get-ItemProperty IIS:\AppPools\TestPool -Name managedRuntimeVersion
Get-ItemProperty IIS:\AppPools\TestPool -Name processModel.identityType
```

Waarde `ApplicationPoolIdentity` betekent dat IIS een eigen virtueel account per pool gebruikt.

```powershell change
Stop-WebAppPool -Name TestPool
Start-WebAppPool -Name TestPool
Restart-WebAppPool -Name TestPool
```

```powershell safe
Get-WinEvent -LogName System -ProviderName WAS -MaxEvents 10
```

## Controle achteraf

- `Get-WebAppPoolState` toont `Started` voor `TestPool`.
- Je hebt de identiteit en de .NET-versie genoteerd.
- Je kunt uitleggen welke foutmelding de website gaf toen de pool gestopt was.
- Je hebt in het systeemlogboek minstens een WAS-melding over de stop of start gevonden.

---
id: oefen-auto-ps-pipeline-filteren
title: Oefenopdracht: Processen filteren, sorteren en selecteren in de PowerShell-pipeline
category: oefenopdrachten
subcategory: automatisering
description: Combineer Where-Object, Sort-Object en Select-Object om de vijf zwaarste processen te tonen.
kind: template
platform: Windows met PowerShell
difficulty: beginner
tech: [PowerShell]
tags: [oefenopdracht, powershell, pipeline, where-object, sort-object, select-object]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert drie cmdlets achter elkaar zetten in een pipeline, zodat je alleen de gegevens overhoudt die je nodig hebt.

## Opdracht

1. Haal alle processen op en bekijk met `Get-Member` welke eigenschappen ze hebben.
2. Houd alleen de processen over die meer dan 50 MB werkgeheugen gebruiken.
3. Sorteer ze van hoog naar laag op werkgeheugen.
4. Toon de eerste vijf met de eigenschappen naam, proces-ID en werkgeheugen in megabytes.
5. Schrijf het resultaat weg naar een CSV-bestand en controleer het bestand.

## Voorbeeldcommando's

```powershell safe
Get-Process | Get-Member -MemberType Property
```

```powershell safe
Get-Process |
    Where-Object { $_.WorkingSet -gt 50MB } |
    Sort-Object WorkingSet -Descending |
    Select-Object -First 5 Name, Id, @{ Name = 'MB'; Expression = { [math]::Round($_.WorkingSet / 1MB, 1) } }
```

Het deel met `@{ Name = ...; Expression = ... }` is een berekende eigenschap. Zo toon je het geheugen in megabytes in plaats van bytes.

```powershell change
Get-Process |
    Where-Object { $_.WorkingSet -gt 50MB } |
    Sort-Object WorkingSet -Descending |
    Select-Object -First 5 Name, Id, WorkingSet |
    Export-Csv -Path .\zwaarste-processen.csv -NoTypeInformation
```

## Veelgemaakte fout

Zet `Select-Object -First 5` niet vóór `Sort-Object`. Dan neem je de eerste vijf processen die toevallig als eerste komen en sorteer je daarna alleen die vijf.

## Controle achteraf

- De uitvoer bevat precies vijf regels met de kolommen Name, Id en MB.
- De waarden staan van hoog naar laag.
- Het bestand `zwaarste-processen.csv` bestaat en bevat dezelfde vijf processen.
- Je kunt uitleggen waarom de volgorde van de cmdlets in de pipeline uitmaakt.

---
id: oefen-auto-ps-try-catch
title: Oefenopdracht: Fouten afvangen met try, catch en ErrorAction in PowerShell
category: oefenopdrachten
subcategory: automatisering
description: Maak een script dat een ontbrekend bestand netjes afhandelt in plaats van af te breken.
kind: template
platform: Windows met PowerShell
difficulty: gemiddeld
tech: [PowerShell]
tags: [oefenopdracht, powershell, try-catch, erroraction, foutafhandeling, script]
wp: [B1-K1-W1, B1-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert dat veel PowerShell-fouten standaard niet door `catch` worden opgevangen, en hoe je dat met `-ErrorAction Stop` wel bereikt.

## Opdracht

1. Voer `Get-Content` uit op een bestand dat niet bestaat en bekijk de melding.
2. Zet het commando in een `try`-blok met een `catch`-blok dat een eigen melding toont. Wat gebeurt er zonder `-ErrorAction Stop`?
3. Voeg `-ErrorAction Stop` toe en test opnieuw.
4. Voeg een `finally`-blok toe dat altijd een regel schrijft, ook bij een fout.
5. Laat het script bij een fout afsluiten met een niet-nul exitcode en controleer die code.

## Voorbeeldscript

```powershell safe
param([string]$Pad = 'C:\Gegevens\ontbreekt.txt')

try {
    $inhoud = Get-Content -Path $Pad -ErrorAction Stop
    Write-Output "Aantal regels: $($inhoud.Count)"
}
catch [System.Management.Automation.ItemNotFoundException] {
    Write-Warning "Het bestand $Pad bestaat niet."
    exit 1
}
catch {
    Write-Warning "Onverwachte fout: $($_.Exception.Message)"
    exit 2
}
finally {
    Write-Output 'Controle afgerond.'
}
```

Sla het script op als `lees-bestand.ps1` en voer het uit. Lees daarna de exitcode uit.

```powershell safe
.\lees-bestand.ps1
$LASTEXITCODE
```

## Uitleg

| Onderdeel | Doel |
| --- | --- |
| `-ErrorAction Stop` | Maakt van een niet-afbrekende fout een afbrekende fout die `catch` kan vangen |
| `catch [type]` | Vangt alleen dat soort fout op |
| `finally` | Draait altijd, ook als er een fout was |
| `exit 1` | Geeft aan de aanroeper door dat het misging |

## Controle achteraf

- Zonder `-ErrorAction Stop` ziet je `catch`-blok de fout niet. Je kunt dat uitleggen.
- Met een niet-bestaand pad toont het script de eigen waarschuwing en `$LASTEXITCODE` is 1.
- Met een bestaand bestand toont het script het aantal regels.
- De regel uit het `finally`-blok verschijnt in beide gevallen.
