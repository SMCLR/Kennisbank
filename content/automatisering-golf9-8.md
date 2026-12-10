---
id: auto-git-worktree-meerdere-branches
title: Tegelijk aan meerdere branches werken met git worktree
category: automatisering
subcategory: Git en versiebeheer
description: Meerdere branches gelijktijdig uitchecken in aparte mappen met git worktree zonder lopend werk te hoeven stashen of opnieuw te klonen.
kind: procedure
platform: Platformonafhankelijk (Git 2.5+)
difficulty: gemiddeld
tech: [Git, Bash, PowerShell]
tags: [Git, worktree, branching, hotfix, workflow, versiebeheer, stash-alternatief, automatisering]
wp: [P2-K1-W2, B1-K2-W1]
related: [git-stash-tijdelijk-werk-opzij-zetten, git-branching-merge-pull-request-workflow, auto-git-cherry-pick-hotfix-branches]
status: practice
errorcodes: []
source: Git-documentatie (git-worktree) | https://git-scm.com/docs/git-worktree | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je midden in een grote wijziging op een feature-branch zit en direct een productie-hotfix of pull-request-review moet uitvoeren, leidt `git stash` en `git switch` vaak tot vervuilde werkbestanden, heropbouw van caches en vergissingen. Met `git worktree` koppel je extra werkmappen aan dezelfde lokale `.git`-database. Elke werkmap heeft een eigen uitgecheckte branch en eigen index, terwijl alle commits, tags en remotes direct gedeeld worden.

## Kernonderdelen en opties

| Subcommando / optie | Functie | Typisch gebruik |
| --- | --- | --- |
| `git worktree add <pad> <branch>` | Maakt een nieuwe werkmap aan voor een bestaande branch | Snel een pull request of release-branch inspecteren |
| `git worktree add -b <nieuwe-branch> <pad> <startpunt>` | Maakt tegelijk een nieuwe branch én werkmap aan | Hotfix starten vanaf `origin/main` |
| `git worktree list` | Toont alle actieve worktrees, hun paden en HEAD | Overzicht houden over openstaande werkmappen |
| `git worktree remove <pad>` | Verwijdert een schone worktree en de administratie ervan | Opruimen nadat een hotfix is gemerged |
| `git worktree prune` | Ruimt achtergebleven metadata op van handmatig verwijderde mappen | Herstellen na een handmatige `rm -rf` |
| `git worktree lock <pad>` | Voorkomt dat `prune` een worktree verwijdert | Worktree op een tijdelijk aangekoppelde schijf beschermen |

## Stappenplan en voorbeeldscript

Plaats extra worktrees altijd buiten de hoofdwerkmap (bijvoorbeeld in een zustermap) zodat build-tools en `.gitignore`-regels niet in de war raken.

```bash safe
# Huidige status en bestaande worktrees bekijken in de hoofdrepository
cd ~/repos/infra-scripts
git status --short
git worktree list
```

Maak vervolgens een aparte werkmap voor een dringende hotfix vanaf de laatste `origin/main` en ruim deze na afronding weer netjes op.

```bash change
# Remote-informatie bijwerken zonder huidige werkmap te raken
git fetch origin

# Nieuwe worktree en branch aanmaken in een zustermap
git worktree add -b hotfix/dns-timeout ../infra-scripts-hotfix origin/main

# In de nieuwe werkmap werken, testen en committen
cd ../infra-scripts-hotfix
git status --short
# ... wijzigingen doorvoeren en testen ...
git add scripts/check-dns.sh
git commit -m "fix(dns): verhoog timeout naar 5 seconden"
git push -u origin hotfix/dns-timeout

# Terug naar hoofdmap en worktree veilig verwijderen
cd ../infra-scripts
git worktree remove ../infra-scripts-hotfix
git branch -d hotfix/dns-timeout
```

## Voorbeeld

```text output
/home/beheer/repos/infra-scripts          a1b2c3d [feature/backup-audit]
/home/beheer/repos/infra-scripts-hotfix   f9e8d7c [hotfix/dns-timeout]
Preparing worktree (new branch 'hotfix/dns-timeout')
HEAD is now at f9e8d7c chore(release): versie 2.4.0
```

## Veelvoorkomende fouten

- **Dezelfde branch in twee worktrees uitchecken**: Git blokkeert dit standaard met `fatal: '<branch>' is already checked out`, omdat twee werkmappen op dezelfde branch elkaars commits zouden overschrijven. Gebruik een aparte branch of `--detach` voor alleen-lezen inspectie.
- **Worktree aanmaken binnen de hoofdrepository**: Een submap in de repository verschijnt als untracked files in de hoofdmap. Plaats worktrees in een zustermap (zoals `../repo-hotfix`) of gebruik een bare-repository als centrale hub.
- **Map handmatig verwijderen zonder `prune`**: Verwijder je een worktree-map via de verkenner of `rm -rf`, dan blijft de branch in Git vergrendeld. Voer `git worktree prune` uit om de koppeling vrij te geven.
- **Niet-gecommitte bestanden of geheimen vergeten**: Bestanden in `.gitignore` (zoals lokale `.env`-bestanden of virtuele omgevingen) worden niet automatisch gekopieerd naar een nieuwe worktree; maak ze daar indien nodig opnieuw aan.

## Controle achteraf

Controleer na het opruimen of alleen de hoofdwerkmap nog geregistreerd staat en of er geen zwevende worktree-metadata achterblijft.

```bash safe
git worktree list --porcelain
git worktree prune --dry-run --verbose
```

---
id: auto-git-rebase-interactive-squash-clean
title: Commit-historie opschonen met git rebase -i
category: automatisering
subcategory: Git en versiebeheer
description: Lokale werkcommits samenvoegen, hernoemen en herordenen met interactieve rebase voor een leesbare pull-request-historie.
kind: procedure
platform: Platformonafhankelijk (Git 2.20+)
difficulty: gemiddeld
tech: [Git, Bash]
tags: [Git, rebase, interactive-rebase, squash, fixup, autosquash, pull-request, versiebeheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [git-branching-merge-pull-request-workflow, git-reflog-verloren-commits-herstellen, git-merge-conflicten-oplossen-stap-voor-stap]
status: practice
errorcodes: []
source: Git-documentatie (git-rebase) | https://git-scm.com/docs/git-rebase | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens het schrijven en testen van automatiseringsscripts ontstaan vaak tientallen kleine tussencommits zoals `wip`, `typo` of `fix lint`. Voordat je een pull request indient, maak je met `git rebase -i` (interactieve rebase) van deze ruwe reeks één of enkele logische, goed omschreven commits. Dat versnelt code reviews en maakt latere analyses met `git bisect` of `git blame` veel betrouwbaarder.

## Kernonderdelen en opties

| Commando / actie in todo-lijst | Effect op de commit | Typisch gebruik |
| --- | --- | --- |
| `pick` (`p`) | Behoudt de commit ongewijzigd | Basiscommit die je wilt laten staan |
| `reword` (`r`) | Behoudt wijzigingen, opent editor voor nieuw bericht | Onduidelijke commitmelding verbeteren |
| `squash` (`s`) | Voegt samen met vorige commit en combineert berichten | Meerdere gerelateerde commits bundelen |
| `fixup` (`f`) | Voegt samen met vorige commit en gooit eigen bericht weg | Kleine typo- of lintfix stilzwijgend wegwerken |
| `drop` (`d`) | Verwijdert de commit volledig | Tijdelijke debug-commit weghalen |
| `git commit --fixup <hash>` | Markeert een commit voor automatische samenvoeging | In combinatie met `git rebase -i --autosquash` |

## Stappenplan en voorbeeldscript

Rebase alleen commits die uitsluitend op jouw eigen feature-branch staan en nog niet zijn samengevoegd in gedeelde branches zoals `main`. Controleer eerst welke commits je gaat herschrijven.

```bash safe
# Bekijk de commits op jouw branch ten opzichte van origin/main
git fetch origin
git log --oneline origin/main..HEAD
```

Gebruik tijdens het werken `--fixup` voor correcties op eerdere commits, en voer vlak voor het pushen een interactieve rebase met `--autosquash` uit.

```bash change
# Voorbeeld: kleine correctie koppelen aan een eerdere commit op dezelfde branch
git add scripts/deploy.sh
git commit --fixup=a1b2c3d

# Interactieve rebase starten ten opzichte van origin/main
git rebase -i --autosquash origin/main

# Als de branch al eerder naar je eigen remote-branch was gepusht: veilig forceren
git push --force-with-lease
```

In de geopende editor ziet de todo-lijst er bijvoorbeeld zo uit:

```text
pick a1b2c3d feat(deploy): voeg idempotente healthcheck toe
fixup 7e8f9a0 fixup! feat(deploy): voeg idempotente healthcheck toe
reword 4c5d6e7 update readme
```

## Voorbeeld

```text output
[detached HEAD 9d8e7f6] feat(deploy): voeg idempotente healthcheck toe
 Date: Wed Dec 9 10:14:22 2026 +0100
 2 files changed, 48 insertions(+), 4 deletions(-)
Successfully rebased and updated refs/heads/feature/deploy-healthcheck.
```

## Veelvoorkomende fouten

- **Gedeelde branches rebasen**: Het herschrijven van commits die al op `main` of een gedeelde team-branch staan veroorzaakt dubbele commits en conflicten bij collega's. Rebase alleen persoonlijke feature-branches.
- **`git push --force` in plaats van `--force-with-lease`**: Een kale `--force` kan ongezien commits overschrijven die een collega of CI-bot ondertussen op jouw branch heeft gezet. `--force-with-lease` weigert de push als de remote-branch is gewijzigd.
- **Paniek bij een rebase-conflict**: Als een conflict optreedt, stopt Git halverwege. Los het conflict op, voer `git add <bestand>` uit en ga verder met `git rebase --continue`, of breek alles veilig af met `git rebase --abort`.
- **Per ongeluk een commit kwijtraken met `drop`**: Oude commit-hashes blijven standaard minimaal 30 dagen bereikbaar via `git reflog`. Je herstelt de oorspronkelijke stand met `git reset --hard ORIG_HEAD` of de specifieke reflog-verwijzing.

## Controle achteraf

Controleer dat de commit-historie lineair en schoon is, en dat het eindresultaat exact overeenkomt met de verwachte wijzigingen ten opzichte van `origin/main`.

```bash safe
git log --oneline --graph origin/main..HEAD
git diff --stat origin/main..HEAD
```

---
id: auto-git-cherry-pick-hotfix-branches
title: Gerichte bugfixes overzetten met git cherry-pick
category: automatisering
subcategory: Git en versiebeheer
description: Specifieke bugfix-commits selectief overzetten naar onderhouds- en release-branches met git cherry-pick zonder ongewenste features mee te nemen.
kind: procedure
platform: Platformonafhankelijk (Git 2.20+)
difficulty: gemiddeld
tech: [Git, Bash]
tags: [Git, cherry-pick, hotfix, release-branch, backport, versiebeheer, onderhoud, workflow]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-git-worktree-meerdere-branches, git-merge-conflicten-oplossen-stap-voor-stap, git-branching-merge-pull-request-workflow]
status: practice
errorcodes: []
source: Git-documentatie (git-cherry-pick) | https://git-scm.com/docs/git-cherry-pick | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een kritieke bug eerst op `main` wordt opgelost maar ook direct naar een oudere release-branch (zoals `release/2.4`) moet worden teruggezet (backport), is `git merge` ongeschikt omdat die ook alle nieuwe, ongeteste features van `main` zou meenemen. Met `git cherry-pick` kopieer je uitsluitend de exacte patch van één of enkele commits naar de doelbranch, inclusief een traceerbare verwijzing naar de originele commit.

## Kernonderdelen en opties

| Optie / vlag | Functie | Typisch gebruik |
| --- | --- | --- |
| `git cherry-pick -x <hash>` | Voegt `(cherry picked from commit <hash>)` toe aan het bericht | Verplichte traceerbaarheid bij backports naar release-branches |
| `git cherry-pick <hash1> <hash2>` | Past meerdere losse commits in volgorde toe | Hotfix bestaande uit twee gekoppelde commits |
| `git cherry-pick <A>^..<B>` | Past een aaneengesloten reeks inclusief `<A>` en `<B>` toe | Reeks opeenvolgende fix-commits overzetten |
| `git cherry-pick -n <hash>` | Past wijzigingen toe in werkmap/index zonder direct te committen | Meerdere patches eerst combineren of extra testen |
| `git cherry-pick -m 1 <merge-hash>` | Cherry-pickt een merge-commit ten opzichte van parent 1 | Hele samengevoegde PR als één patch overzetten |
| `git cherry-pick --abort` | Maakt een vastgelopen cherry-pick volledig ongedaan | Terug naar de schone uitgangssituatie bij grote conflicten |

## Stappenplan en voorbeeldscript

Zoek eerst de exacte commit-hash op `main` en controleer met `git show` of de commit zelfstandig en klein genoeg is om over te zetten.

```bash safe
# Laatste commits op origin/main bekijken en specifieke patch controleren
git fetch origin
git log --oneline -n 10 origin/main
git show --stat 3f8a12c
```

Schakel over naar een schone hotfix-branch gebaseerd op de release-branch en pas de commit toe met `-x`.

```bash change
# Backport-branch aanmaken vanaf de doel-releasebranch
git switch -c backport/2.4-fix-tls-cert origin/release/2.4

# Commit selectief overzetten met bronvermelding
git cherry-pick -x 3f8a12c

# Tests draaien en pushen voor pull request naar release/2.4
git push -u origin backport/2.4-fix-tls-cert
```

Als er tijdens het overzetten een merge-conflict ontstaat, los je het bestand op en vervolg je het proces:

```bash change
# Na handmatig oplossen van het conflict in config/tls.yaml
git add config/tls.yaml
git cherry-pick --continue
```

## Voorbeeld

```text output
[backport/2.4-fix-tls-cert 8b4e21a] fix(tls): valideer ketencertificaat voor herladen
 Date: Tue Dec 8 15:40:11 2026 +0100
 1 file changed, 14 insertions(+), 2 deletions(-)
```

## Veelvoorkomende fouten

- **Vergeten de `-x`-vlag te gebruiken**: Een cherry-pick maakt altijd een nieuwe commit-hash aan. Zonder `-x` zie je later niet meer eenvoudig terug uit welke `main`-commit de fix afkomstig is.
- **Cherry-picken van een merge-commit zonder `-m 1`**: Git weigert dit met `error: commit <hash> is a merge but no -m option was given`. Gebruik `-m 1` (de mainline-parent) of cherry-pick liever de individuele commits.
- **Afhankelijkheden over het hoofd zien**: Als de gekozen commit functies of variabelen aanroept uit een eerdere commit die niet op de release-branch staat, slaagt de cherry-pick soms zonder merge-conflict maar faalt het script tijdens uitvoering. Draai daarom altijd tests na elke cherry-pick.
- **Onnodig cherry-picken in plaats van mergen**: Gebruik cherry-pick niet als standaard vervanging voor merge of rebase op reguliere feature-branches; dubbele patches kunnen bij latere merges tot onnodige conflicten leiden.

## Controle achteraf

Controleer de commitmelding, de exacte diff en of de patch inhoudelijk overeenkomt met de broncommit op `main`.

```bash safe
git log -n 1 --stat
git show --no-patch HEAD
```

---
id: auto-git-signed-commits-ssh-gpg
title: Commits en tags ondertekenen met SSH-sleutels in Git
category: automatisering
subcategory: Git en versiebeheer
description: Commits en tags cryptografisch ondertekenen en lokaal verifiëren met bestaande SSH-sleutels via gpg.format = ssh in Git.
kind: procedure
platform: Platformonafhankelijk (Git 2.34+, OpenSSH 8.0+)
difficulty: gemiddeld
tech: [Git, OpenSSH, Linux, Windows]
tags: [Git, SSH, commit-signing, security, gpg.format, allowedSignersFile, verified, integriteit]
wp: [P2-K1-W2, B1-K3-W2]
related: [git-tags-releases-hooks-precommit, auto-git-hooks-server-side-branch-protection, git-voor-beheerders-workflow]
status: practice
errorcodes: []
source: Git-documentatie (git-config gpg.format) | https://git-scm.com/docs/git-config#Documentation/git-config.txt-gpgformat | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Git kan iedereen lokaal elke willekeurige `user.name` en `user.email` instellen. Voor beheer-repositories, IaC-pipelines en releases wil je aantoonbaar kunnen bewijzen dat een commit of tag echt door een geautoriseerde beheerder is gemaakt. Sinds Git 2.34 heb je daarvoor geen complex GPG-sleutelbeheer meer nodig: je kunt direct je moderne Ed25519 SSH-sleutel gebruiken via `gpg.format = ssh`.

## Kernonderdelen en opties

| Git-instelling / bestand | Functie | Aanbevolen waarde |
| --- | --- | --- |
| `gpg.format` | Kiest het ondertekeningsmechanisme (`openpgp`, `x509`, `ssh`) | `ssh` |
| `user.signingkey` | Pad naar de publieke SSH-sleutel (of sleutelinhoud) | `~/.ssh/id_ed25519_signing.pub` |
| `commit.gpgsign` | Ondertekent elke nieuwe commit automatisch | `true` |
| `tag.gpgsign` | Ondertekent elke geannoteerde tag automatisch | `true` |
| `gpg.ssh.allowedSignersFile` | Lokaal vertrouwensbestand met toegestane e-mailadressen en publieke sleutels | `~/.config/git/allowed_signers` |
| `git log --show-signature` | Toont en valideert de cryptografische handtekening per commit | Controle bij reviews en audits |

## Stappenplan en voorbeeldscript

Genereer bij voorkeur een aparte Ed25519-sleutel voor commit-signing (of gebruik je bestaande sleutel), configureer Git en maak het `allowed_signers`-bestand aan zodat ook lokale verificatie direct werkt.

```bash change
# Aparte SSH-sleutel voor ondertekening genereren (stel een sterke passphrase in)
ssh-keygen -t ed25519 -C "beheerder@voorbeeld.nl" -f ~/.ssh/id_ed25519_signing

# Git globaal instellen op SSH-ondertekening
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519_signing.pub
git config --global commit.gpgsign true
git config --global tag.gpgsign true

# Allowed signers bestand aanmaken voor lokale verificatie
mkdir -p ~/.config/git
PUBKEY=$(cat ~/.ssh/id_ed25519_signing.pub)
echo "beheerder@voorbeeld.nl namespaces=\"git\" ${PUBKEY}" >> ~/.config/git/allowed_signers
git config --global gpg.ssh.allowedSignersFile ~/.config/git/allowed_signers
```

Voeg daarna dezelfde publieke sleutel (`~/.ssh/id_ed25519_signing.pub`) in GitHub, GitLab of Azure DevOps toe als **Signing Key** (let op: op GitHub is een *Authentication Key* iets anders dan een *Signing Key*). Test vervolgens een ondertekende commit en tag.

```bash change
git commit --allow-empty -m "chore(security): test SSH commit signing"
git tag -s v1.0.0-test -m "Ondertekende testtag"
```

## Voorbeeld

```text output
commit 4a7c9e21f8b3d0123456789abcdef0123456789a (HEAD -> main, tag: v1.0.0-test)
Good "git" signature for beheerder@voorbeeld.nl with ED25519 key SHA256:xYzAbC1234567890ExampleFingerprint
Author: Beheerder <beheerder@voorbeeld.nl>
Date:   Wed Dec 9 11:05:19 2026 +0100

    chore(security): test SSH commit signing
```

## Veelvoorkomende fouten

- **Sleutel alleen als Authentication Key toegevoegd**: Op GitHub toont een commit pas het label *Verified* als de publieke sleutel expliciet als **Signing Key** is geregistreerd én het e-mailadres overeenkomt met `git config user.email`.
- **Verouderde Git- of OpenSSH-versie**: SSH-ondertekening vereist minimaal Git 2.34 en OpenSSH 8.0 (`ssh-keygen -Y sign`). Op oudere Linux-distributies of Windows-builds moet je eerst Git en OpenSSH bijwerken.
- **Verificatie faalt met `gpg.ssh.allowedSignersFile needs to be configured`**: Ondertekenen werkt zonder dit bestand, maar `git log --show-signature` en `git verify-commit` kunnen de handtekening lokaal pas vertrouwen als het bestand bestaat en is ingesteld.
- **Passphrase telkens opnieuw moeten invoeren**: Laad de sleutel éénmalig per sessie in `ssh-agent` (`ssh-add ~/.ssh/id_ed25519_signing`) zodat ondertekenen soepel blijft zonder onbeveiligde sleutels zonder passphrase te gebruiken.

## Controle achteraf

Verifieer de laatste commit en tag met de ingebouwde verificatiecommando's van Git.

```bash safe
git verify-commit HEAD
git verify-tag v1.0.0-test
git log -n 3 --show-signature
```

---
id: auto-git-submodules-vs-subtree
title: Gedeelde scripts beheren met Submodules, Subtree en packages
category: automatisering
subcategory: Git en versiebeheer
description: Afwegen en inrichten van Git Submodules versus Git Subtree en package registries voor het delen van herbruikbare beheerscripts.
kind: concept
platform: Platformonafhankelijk (Git 2.20+)
difficulty: gemiddeld
tech: [Git, Bash, PowerShell, Python]
tags: [Git, submodules, subtree, monorepo, package-registry, bibliotheken, hergebruik, versiebeheer]
wp: [P2-K1-W2, P2-K1-W1]
related: [git-voor-beheerders-workflow, auto-git-sparse-checkout-monorepo, git-tags-releases-hooks-precommit]
status: practice
errorcodes: []
source: Git-documentatie (git-submodule) | https://git-scm.com/docs/git-submodule | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een beheerteam meerdere repositories onderhoudt (bijvoorbeeld voor netwerk, Windows en cloud), ontstaat de behoefte om gedeelde helper-functies (logging, API-clients, notificaties) centraal te beheren zonder kopiëren en plakken. Git biedt hiervoor `git submodule` en `git subtree`, terwijl een interne package registry (zoals een private PowerShell Gallery, PyPI of GitHub Packages) vaak een beter schaalbaar alternatief is. De juiste keuze voorkomt gebroken pipelines en frustratie bij teamleden.

## Kernonderdelen en opties

| Aanpak | Hoe het werkt | Voordelen | Nadelen |
| --- | --- | --- | --- |
| **Git Submodule** | Slaat alleen een verwijzing (exacte commit-hash) op naar een externe repo | Strikte versiepinning; bronrepo blijft klein | Extra kloonstappen (`--recurse-submodules`); detached HEAD verwart gebruikers |
| **Git Subtree** | Kopieert de code van een externe repo fysiek in een submap | Gewone `git clone` werkt direct; geen `.gitmodules` nodig | Commit-historie wordt groter; terugpushen van wijzigingen is omslachtiger |
| **Package Registry** | Publiceert geversioneerde pakketten (Python wheel, PS-module, Terraform module) | Semantische versies (`1.4.2`); schone afhankelijkheden in CI/CD | Vereist eigen registry of artefact-feed en release-pipeline |

## Stappenplan en voorbeeldscript

Kies **Git Submodule** wanneer je een strikte verwijzing naar een externe configuratie- of Ansible-rol wilt vastpinnen. Kies **Git Subtree** als je wilt dat collega's en CI-runners de repository zonder extra vlaggen kunnen klonen. Kies een **Package Registry** zodra meer dan drie repositories dezelfde code hergebruiken.

Voorbeeld met **Git Submodule**:

```bash change
# Submodule toevoegen aan een bestaande beheer-repository
git submodule add -b main https://git.voorbeeld.nl/infra/shared-lib.git libs/shared
git commit -m "chore(deps): voeg shared-lib submodule toe"

# Repository inclusief submodules klonen op een andere machine of CI-runner
git clone --recurse-submodules https://git.voorbeeld.nl/infra/backup-automation.git

# Submodule bewust bijwerken naar de nieuwste commit op de gevolgde branch
git submodule update --remote --merge libs/shared
git add libs/shared
git commit -m "chore(deps): werk shared-lib bij"
```

Voorbeeld met **Git Subtree**:

```bash change
# Remote toevoegen en de gedeelde bibliotheek met --squash in libs/shared plaatsen
git remote add shared-lib https://git.voorbeeld.nl/infra/shared-lib.git
git subtree add --prefix=libs/shared shared-lib main --squash

# Later bijwerken vanuit de bronrepository
git subtree pull --prefix=libs/shared shared-lib main --squash
```

## Voorbeeld

```text output
Cloning into '/home/beheer/repos/backup-automation/libs/shared'...
remote: Enumerating objects: 42, done.
remote: Counting objects: 100% (42/42), done.
Submodule path 'libs/shared': checked out 'e4c91b2a7f0d3e8123456789abcdef0123456789'
```

## Veelvoorkomende fouten

- **Lege submodule-map na `git clone`**: Zonder `--recurse-submodules` blijft de submap leeg. Herstel dit in een bestaande kloon met `git submodule update --init --recursive`.
- **Committen in detached HEAD binnen een submodule**: Wijzigingen die je rechtstreeks in een submodule commit zonder eerst een branch uit te checken, kunnen verloren gaan bij de volgende `git submodule update`. Werk bij voorkeur in de bronrepository en werk daarna de verwijzing bij.
- **Vergeten `--squash` bij `git subtree`**: Zonder `--squash` wordt de volledige commit-historie van de externe repository in jouw hoofdrepository geïmporteerd, wat `git log` onoverzichtelijk maakt.
- **Submodules gebruiken voor snel veranderende code**: Als de gedeelde bibliotheek dagelijks wijzigt, kost het telkens bijwerken van submodule-pointers in tien repositories te veel tijd; stap dan over op een package registry of een monorepo.

## Controle achteraf

Controleer bij submodules de exacte commit-status en eventuele niet-geïnitialiseerde verwijzingen, en controleer bij subtrees de laatste importcommit.

```bash safe
git submodule status --recursive
git log --oneline -n 3 -- libs/shared
```

---
id: auto-git-gitleaks-trufflehog-precommit
title: Secrets blokkeren in Git met gitleaks en pre-commit
category: automatisering
subcategory: Git en versiebeheer
description: Voorkomen dat wachtwoorden, API-keys en privésleutels worden gecommit met gitleaks als lokale pre-commit hook en als CI-check.
kind: procedure
platform: Platformonafhankelijk (Linux / macOS / Windows)
difficulty: gemiddeld
tech: [Git, gitleaks, pre-commit, CI/CD]
tags: [Git, gitleaks, pre-commit, secret-scanning, security, hooks, devsecops, preventie]
wp: [P2-K1-W2, B1-K3-W2]
related: [git-geheim-gecommit-verhelpen-historie-opschonen, secrets-uit-scripts-houden-keuzehulp, git-tags-releases-hooks-precommit]
status: practice
errorcodes: []
source: Gitleaks-documentatie | https://github.com/gitleaks/gitleaks | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een eenmaal gepusht wachtwoord of API-token moet direct als gecompromitteerd worden beschouwd en worden geroteerd, zelfs als je de Git-historie daarna herschrijft. Door `gitleaks` te koppelen aan het `pre-commit`-framework controleer je elke staged wijziging automatisch op uw werkstation vóórdat de commit ontstaat. Combineer dit altijd met een server-side scan in CI/CD, omdat lokale hooks door een gebruiker kunnen worden overgeslagen.

## Kernonderdelen en opties

| Onderdeel / commando | Functie | Typisch gebruik |
| --- | --- | --- |
| `gitleaks protect --staged` | Scant alleen wijzigingen in de Git-index (staging area) | Snel scannen in een pre-commit hook |
| `gitleaks detect --source .` | Scant de volledige repository en commit-historie | Eenmalige audit of CI-pipeline |
| `.pre-commit-config.yaml` | Definieert gedeelde hooks en versies voor het hele team | Uniforme lokale controles in elke kloon |
| `.gitleaks.toml` | Aangepaste regels en allowlists voor valse positieven | Testfixtures of documentatievoorbeelden uitsluiten |
| `gitleaks:allow` (inline comment) | Negeert één specifieke regel bij de scan | Bewust veilig voorbeeld in een unit-test markeren |

## Stappenplan en voorbeeldscript

Maak een `.pre-commit-config.yaml` aan in de root van de repository met een vastgepinde versie van `gitleaks`.

```yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.21.2
    hooks:
      - id: gitleaks
```

Voeg optioneel een `.gitleaks.toml` toe om eigen interne tokenpatronen te detecteren of bekende testbestanden gecontroleerd uit te sluiten.

```toml
title = "Interne Gitleaks configuratie"

[extend]
useDefault = true

[allowlist]
description = "Sluit geanonimiseerde testfixtures uit"
paths = [
  '''tests/fixtures/dummy-config\.json$'''
]
```

Installeer `pre-commit` en activeer de hook in de lokale repository, en voer direct een volledige controle uit.

```bash change
# pre-commit installeren (via pipx of pakketbeheerder) en hook activeren
pipx install pre-commit
pre-commit install

# Handmatig testen op alle bestaande bestanden
pre-commit run --all-files
```

Voeg daarnaast een CI-stap toe (bijvoorbeeld in GitHub Actions) zodat `--no-verify` nooit ongemerkt geheimen in `main` kan krijgen:

```bash safe
# Voorbeeldcommando voor een CI-runner op de commit-reeks van een pull request
gitleaks detect --source . --log-opts="origin/main..HEAD" --redact --exit-code 1
```

## Voorbeeld

```text output
gitleaks.................................................................Failed
- hook id: gitleaks
- exit code: 1

Finding:     API_TOKEN="<REDACTED>"
Secret:      REDACTED
RuleID:      generic-api-key
Entropy:     4.18
File:        scripts/sync-cmdb.ps1
Line:        12
WRN leaks found: 1
```

## Veelvoorkomende fouten

- **Alleen vertrouwen op lokale pre-commit hooks**: Een ontwikkelaar of beheerder kan altijd `git commit --no-verify` gebruiken of vergeten `pre-commit install` uit te voeren. Draai `gitleaks` daarom verplicht ook in CI/CD.
- **Valse positieven oplossen door hele mappen uit te sluiten**: Het volledig uitsluiten van `scripts/` ondermijnt de beveiliging. Gebruik liever gerichte pad-regexes in `.gitleaks.toml` of een inline `# gitleaks:allow` op een aantoonbaar nep-voorbeeld.
- **Geheim in CI-logs zichtbaar maken**: Vergeet bij CI-runs de vlag `--redact` niet; anders print de scanner het gevonden wachtwoord mogelijk letterlijk in de build-uitvoer.
- **Vergeten het geheim alsnog te roteren bij een eerdere push**: Als `gitleaks detect` een historisch lek vindt in oude commits, is het verwijderen uit Git onvoldoende; trek de sleutel direct in bij de aanbieder.

## Controle achteraf

Controleer dat de hook actief is in `.git/hooks/pre-commit` en dat `gitleaks` schoon eindigt op de actuele repository.

```bash safe
test -x .git/hooks/pre-commit && echo "pre-commit hook is actief"
gitleaks protect --staged --redact --verbose
```

---
id: auto-policy-opa-rego-conftest-validatie
title: Policy-as-Code afdwingen met OPA, Rego en Conftest
category: automatisering
subcategory: Infrastructure as Code
description: Terraform-, Kubernetes- en Docker-configuraties automatisch toetsen aan beveiligings- en naamgevingsbeleid met Open Policy Agent (OPA) en Conftest.
kind: procedure
platform: Platformonafhankelijk (Linux / macOS / Windows)
difficulty: gevorderd
tech: [OPA, Rego, Conftest, CI/CD, Docker]
tags: [Policy-as-Code, OPA, Rego, Conftest, compliance, Dockerfile, Kubernetes, Terraform, CI/CD]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-git-gitleaks-trufflehog-precommit, auto-git-hooks-server-side-branch-protection, git-voor-beheerders-workflow]
status: practice
errorcodes: []
source: Conftest-documentatie | https://www.conftest.dev/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatige controle van Dockerfiles, Kubernetes-manifesten en Terraform-plannen is foutgevoelig en schaalt niet. Met **Policy-as-Code** leg je beveiligings- en kwaliteitsregels vast als versiebeheerde code in de beleidstaal **Rego** van Open Policy Agent (OPA). Met de CLI-tool **Conftest** toets je configuratiebestanden (YAML, JSON, HCL, Dockerfile, INI) direct lokaal en in CI/CD, zodat onveilige configuraties al vóór deployment worden geblokkeerd.

## Kernonderdelen en opties

| Onderdeel / commando | Functie | Typisch gebruik |
| --- | --- | --- |
| `deny[msg]` / `deny contains msg` | Harde overtreding; laat `conftest` falen (exitcode 1) | Root-containers of publieke S3-buckets blokkeren |
| `warn[msg]` / `warn contains msg` | Waarschuwing; blokkeert standaard niet tenzij `--fail-on-warn` | Ontbrekende labels of verouderde best practices melden |
| `conftest test <bestand>` | Valideert configuratiebestanden tegen `policy/*.rego` | Lokale check en CI/CD-poortwachter |
| `conftest verify` | Draait unit-tests (`*_test.rego`) voor het beleid zelf | Voorkomen dat beleidsregels zelf fouten bevatten |
| `terraform show -json tfplan` | Zet een Terraform-plan om naar JSON voor Conftest | Evalueren van daadwerkelijke berekende waarden |

## Stappenplan en voorbeeldscript

Maak een map `policy/` aan met een Rego-beleidsbestand dat controleert of een Kubernetes Deployment geen `latest`-tag gebruikt en niet als `root` draait.

```rego
package main

import rego.v1

deny contains msg if {
  input.kind == "Deployment"
  container := input.spec.template.spec.containers[_]
  endswith(container.image, ":latest")
  msg := sprintf("Container '%s' gebruikt de onvoorspelbare ':latest'-tag", [container.name])
}

deny contains msg if {
  input.kind == "Deployment"
  container := input.spec.template.spec.containers[_]
  not container.securityContext.runAsNonRoot
  msg := sprintf("Container '%s' moet securityContext.runAsNonRoot=true instellen", [container.name])
}
```

Schrijf direct een unit-test in `policy/deployment_test.rego` zodat wijzigingen in je beleid ook getest worden:

```rego
package main

import rego.v1

test_deny_latest_tag if {
  result := deny with input as {
    "kind": "Deployment",
    "spec": {"template": {"spec": {"containers": [
      {"name": "api", "image": "nginx:latest", "securityContext": {"runAsNonRoot": true}}
    ]}}}
  }
  count(result) == 1
}
```

Voer eerst de beleidstests uit en toets daarna de echte configuratiebestanden:

```bash safe
# 1. Unit-tests van de Rego-regels zelf verifiëren
conftest verify -p policy

# 2. Kubernetes-manifesten controleren
conftest test k8s/deployment.yaml -p policy

# 3. Terraform-plan als JSON controleren
terraform plan -out=tfplan.binary
terraform show -json tfplan.binary > tfplan.json
conftest test tfplan.json -p policy
```

## Voorbeeld

```text output
FAIL - k8s/deployment.yaml - main - Container 'api' gebruikt de onvoorspelbare ':latest'-tag
FAIL - k8s/deployment.yaml - main - Container 'api' moet securityContext.runAsNonRoot=true instellen

2 tests, 0 passed, 0 warnings, 2 failures, 0 exceptions
```

## Veelvoorkomende fouten

- **Verkeerde `package`-naam zonder `--namespace`**: Conftest zoekt standaard naar regels in `package main`. Gebruik je `package kubernetes.security`, geef dan `--namespace kubernetes.security` mee of gebruik `--all-namespaces`.
- **Rego v0- en v1-syntax door elkaar gebruiken**: Sinds OPA v1 is `import rego.v1` met `contains` en `if` de standaard. Meng geen oude `deny[msg] { ... }` met v1-regels in hetzelfde bestand.
- **Ruwe `.tf`-bestanden scannen in plaats van `tfplan.json`**: In ruwe HCL-bestanden zijn variabelen en modules nog niet ingevuld. Evalueer bij Terraform altijd de JSON-uitvoer van `terraform show -json` voor betrouwbare resultaten.
- **Geen unit-tests voor beleid**: Een kleine typfout in een pad zoals `input.spec.containers` (in plaats van `input.spec.template.spec.containers`) zorgt ervoor dat een `deny`-regel nooit afgaat en dus een vals gevoel van veiligheid geeft.

## Controle achteraf

Verifieer dat zowel `conftest verify` (de beleidstests) als `conftest test` op een conforme configuratie met exitcode `0` eindigen.

```bash safe
conftest verify -p policy --output table
conftest test k8s/deployment-compliant.yaml -p policy --no-fail=false
```

---
id: auto-git-hooks-server-side-branch-protection
title: Branch protection, CODEOWNERS en statuschecks inrichten
category: automatisering
subcategory: Git en versiebeheer
description: Beheer-repositories beveiligen tegen directe pushes en ongeteste wijzigingen met branch protection rules, CODEOWNERS en verplichte CI-statuschecks.
kind: procedure
platform: GitHub / GitLab / Azure DevOps
difficulty: gemiddeld
tech: [Git, GitHub, CI/CD, YAML]
tags: [Git, branch-protection, CODEOWNERS, pull-request, statuschecks, governance, security, rulesets]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-git-signed-commits-ssh-gpg, auto-git-gitleaks-trufflehog-precommit, auto-policy-opa-rego-conftest-validatie]
status: practice
errorcodes: []
source: GitHub-documentatie (Protected branches & CODEOWNERS) | https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Lokale Git-hooks (`pre-commit`, `pre-push`) zijn handig voor snelle feedback, maar bieden geen harde beveiliging omdat elke gebruiker ze kan overslaan met `--no-verify`. Voor productie-kritische beheer-repositories dwing je kwaliteit en vier-ogen-principe server-side af via branch protection rules (of rulesets), verplichte statuschecks uit CI/CD en een `CODEOWNERS`-bestand dat automatisch de juiste domeinspecialisten aanwijst als reviewer.

## Kernonderdelen en opties

| Beveiligingsmaatregel | Werking | Aanbevolen instelling voor `main` |
| --- | --- | --- |
| **Require a pull request before merging** | Blokkeert directe `git push` naar `main` | Verplicht; minimaal 1 of 2 goedkeuringen |
| **Require review from Code Owners** | Vereist goedkeuring van eigenaar uit `CODEOWNERS` | Aan voor infrastructuur, CI en security-mappen |
| **Dismiss stale PR approvals** | Trekt eerdere goedkeuring in bij nieuwe commits | Aan, voorkomt ongecontroleerde aanpassingen achteraf |
| **Require status checks to pass** | Vereist groene CI-jobs (lint, gitleaks, conftest, tests) | Aan + *Require branches to be up to date* |
| **Require signed commits** | Weigert niet-ondertekende commits | Aan in combinatie met SSH/GPG-signing |
| **Do not allow bypassing (enforce admins)** | Geldt ook voor repository-beheerders | Aan, behalve eventueel een gedocumenteerd break-glass-proces |

## Stappenplan en voorbeeldscript

Plaats een `.github/CODEOWNERS`-bestand (of `CODEOWNERS` in de root voor GitLab) om eigenaarschap per map of bestandstype vast te leggen. De laatste passende regel wint.

```text
# Standaard eigenaar voor de gehele repository
*                           @organisatie/platform-beheer

# Kritieke pijplijnen en beleid vereisen security-review
/.github/workflows/         @organisatie/platform-beheer @organisatie/security-team
/policy/                    @organisatie/security-team

# Netwerk- en firewall-configuraties
/terraform/network/         @organisatie/netwerk-beheer
```

Configureer branch protection reproduceerbaar via de GitHub CLI (`gh api`) in plaats van handmatig klikken, zodat je instellingen auditbaar en herhaalbaar blijven over meerdere repositories.

```bash change
# Branch protection op 'main' instellen via GitHub REST API (met gh CLI)
gh api \
  --method PUT \
  -H "Accept: application/vnd.github+json" \
  /repos/organisatie/infra-beheer/branches/main/protection \
  --input - << 'EOF'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["gitleaks", "conftest-policy", "shellcheck"]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": true,
    "required_approving_review_count": 1
  },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
EOF
```

## Voorbeeld

```text output
{
  "url": "https://api.github.com/repos/organisatie/infra-beheer/branches/main/protection",
  "required_status_checks": {
    "strict": true,
    "contexts": [
      "gitleaks",
      "conftest-policy",
      "shellcheck"
    ]
  },
  "enforce_admins": {
    "enabled": true
  }
}
```

## Veelvoorkomende fouten

- **Verkeerde naam van statuscheck**: Als een CI-job in YAML `name: Lint & ShellCheck` heet, maar je vult `shellcheck` in bij de verplichte checks, blijft de pull request eeuwig hangen op *Expected — Waiting for status to be reported*. Controleer exact de check-naam uit een eerdere PR.
- **Syntaxfout in `CODEOWNERS`**: Een ongeldige teamnaam of een team zonder schrijfrechten op de repository maakt de regel stilzwijgend ongeldig. Controleer de status van het bestand in de GitHub-UI (er verschijnt direct een waarschuwing bij fouten).
- **Admins uitzonderen zonder noodzaak**: Wanneer *Include administrators* uitstaat, pushen senior beheerders in haast toch rechtstreeks naar `main`, waarmee de audittrail en CI-controles worden omzeild.
- **Vergeten force-push en branch-deletie te blokkeren**: Zonder `allow_force_pushes: false` kan een mislukte rebase alsnog de volledige historie van `main` overschrijven.

## Controle achteraf

Lees de actieve branch protection uit via de CLI en test of een directe push op `main` daadwerkelijk wordt geweigerd.

```bash safe
gh api /repos/organisatie/infra-beheer/branches/main/protection --jq '{
  admins: .enforce_admins.enabled,
  checks: .required_status_checks.contexts,
  codeowners: .required_pull_request_reviews.require_code_owner_reviews
}'
```

---
id: auto-git-sparse-checkout-monorepo
title: Grote monorepo's snel klonen met partial clone en sparse-checkout
category: automatisering
subcategory: Git en versiebeheer
description: Grote infrastructuur-monorepo's snel en schijfzuinig klonen door alleen benodigde mappen en blobs op te halen met --filter=blob:none en git sparse-checkout.
kind: procedure
platform: Platformonafhankelijk (Git 2.25+)
difficulty: gemiddeld
tech: [Git, Bash]
tags: [Git, sparse-checkout, partial-clone, blobless-clone, monorepo, performance, schijfruimte, CI/CD]
wp: [P2-K1-W2, P2-K1-W1]
related: [auto-git-submodules-vs-subtree, auto-git-lfs-binaire-bestanden-beheren, git-voor-beheerders-workflow]
status: practice
errorcodes: []
source: Git-documentatie (git-sparse-checkout) | https://git-scm.com/docs/git-sparse-checkout | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In grote infrastructuur-monorepo's met duizenden Terraform-modules, Ansible-rollen en documentatie kan een reguliere `git clone` minuten duren en gigabytes aan schijfruimte innemen. Door een **blobless partial clone** (`--filter=blob:none`) te combineren met `git sparse-checkout` (in cone-modus) haalt Git alleen de commit- en boomstructuur op en downloadt het uitsluitend de bestandsinhoud van de mappen waaraan jij of jouw CI-pipeline daadwerkelijk werkt.

## Kernonderdelen en opties

| Optie / commando | Functie | Typisch gebruik |
| --- | --- | --- |
| `git clone --filter=blob:none --no-checkout <url>` | Kloont historie zonder bestandsinhoud (blobs) te downloaden | Snel starten met een grote monorepo |
| `git clone --filter=blob:none --sparse <url>` | Doet direct een blobless clone met alleen rootbestanden uitgecheckt | Kortste manier voor interactief gebruik |
| `git sparse-checkout set <map1> <map2>` | Bepaalt exact welke submappen in de werkmap verschijnen | Alleen `terraform/network` en `scripts/shared` uitchecken |
| `git sparse-checkout add <map>` | Voegt extra map toe aan de huidige selectie | Extra module tijdelijk erbij pakken |
| `git sparse-checkout list` | Toont alle momenteel uitgecheckte paden | Controleren welke mappen actief zijn |
| `git sparse-checkout disable` | Schakelt sparse-checkout uit en checkt de volledige repo uit | Terugkeren naar volledige werkmap |

## Stappenplan en voorbeeldscript

Gebruik de moderne **cone-modus** (standaard sinds Git 2.37). Deze werkt op mapniveau in plaats van complexe `.gitignore`-patronen en is daardoor aanzienlijk sneller op grote repositories.

```bash change
# 1. Blobless clone uitvoeren met sparse-checkout geactiveerd (alleen rootbestanden)
git clone --filter=blob:none --sparse https://git.voorbeeld.nl/infra/platform-monorepo.git
cd platform-monorepo

# 2. Alleen de benodigde submappen uitchecken (cone-modus)
git sparse-checkout set terraform/network scripts/dns-checks

# 3. Later een extra map toevoegen zonder opnieuw te klonen
git sparse-checkout add policy/conftest
```

Voor CI/CD-runners die alleen de laatste commit van één specifieke map nodig hebben, combineer je dit met `--depth=1`:

```bash change
git clone --depth=1 --filter=blob:none --sparse https://git.voorbeeld.nl/infra/platform-monorepo.git ci-work
cd ci-work
git sparse-checkout set scripts/dns-checks
```

## Voorbeeld

```text output
Cloning into 'platform-monorepo'...
remote: Enumerating objects: 18420, done.
remote: Counting objects: 100% (18420/18420), done.
remote: Compressing objects: 100% (4120/4120), done.
Receiving objects: 100% (18420/18420), 6.42 MiB | 18.50 MiB/s, done.
Updating files: 100% (142/142), done.
```

## Veelvoorkomende fouten

- **Offline werken met een blobless clone**: Omdat blobs on-demand vanaf de server worden opgehaald zodra je een andere map of oude commit bekijkt (`git blame`, `git diff`), vereisen die acties netwerkverbinding met de remote.
- **Verkeerde padnotatie in cone-modus**: In cone-modus geef je mappen op (zoals `terraform/network`), geen individuele bestandsnamen of wildcards zoals `*.tf`. Wil je toch bestands-patronen gebruiken, dan moet je expliciet `--no-cone` opgeven (trager).
- **Vergeten dat rootbestanden altijd blijven staan**: In cone-modus blijven bestanden in de root van de repository (zoals `.gitignore`, `README.md` en `.pre-commit-config.yaml`) bewust zichtbaar zodat tooling blijft werken.
- **Oude Git-server zonder partial-clone-ondersteuning**: Als de Git-server `uploadpack.allowFilter` niet ondersteunt, valt Git terug op een volledige download met een waarschuwing; controleer de serverversie bij zelfgehoste instanties.

## Controle achteraf

Controleer de actieve sparse-checkout-configuratie en vergelijk de schijfruimte van de werkmap.

```bash safe
git sparse-checkout list
git config --get-all extensions.partialClone
du -sh . .git
```

---
id: auto-git-lfs-binaire-bestanden-beheren
title: Grote binaire bestanden beheren met Git LFS
category: automatisering
subcategory: Git en versiebeheer
description: Grote binaire bestanden zoals installers, ISO's en documenten buiten de kernhistorie van Git houden met Git Large File Storage (LFS).
kind: procedure
platform: Platformonafhankelijk (Git + Git LFS)
difficulty: gemiddeld
tech: [Git, Git LFS, Bash]
tags: [Git, Git-LFS, binaire-bestanden, gitattributes, opslag, performance, migratie, versiebeheer]
wp: [P2-K1-W2, B1-K2-W1]
related: [auto-git-sparse-checkout-monorepo, git-geheim-gecommit-verhelpen-historie-opschonen, git-voor-beheerders-workflow]
status: practice
errorcodes: []
source: Git LFS-documentatie | https://git-lfs.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Git is geoptimaliseerd voor tekstbestanden die efficiënt als delta's kunnen worden gecomprimeerd. Wanneer binaire bestanden (zoals `.msi`-installers, `.zip`-archieven, `.pdf`-handleidingen of testimages) regelmatig worden gewijzigd en direct in Git worden gecommit, groeit de `.git`-map exponentieel omdat elke kloon alle historische versies moet downloaden. **Git LFS** (Large File Storage) vervangt deze bestanden in de Git-historie door kleine tekstuele pointer-bestanden van enkele regels en slaat de echte binaire inhoud op een aparte LFS-opslagserver op.

## Kernonderdelen en opties

| Commando / bestand | Functie | Typisch gebruik |
| --- | --- | --- |
| `git lfs install` | Registreert de clean/smudge-filters éénmalig in je gebruikersconfiguratie | Eenmalige setup op elk werkstation |
| `git lfs track "*.zip"` | Voegt een patroon toe aan `.gitattributes` voor LFS-beheer | Vastleggen welke extensies via LFS lopen |
| `.gitattributes` | Versiebeheerd configuratiebestand dat LFS-regels deelt met het team | Moet altijd worden gecommit vóór de binaire bestanden |
| `git lfs ls-files` | Toont welke bestanden in de huidige commit via LFS worden beheerd | Verificatie dat een bestand echt een pointer is |
| `git lfs migrate import` | Zet reeds gecommitte grote bestanden met terugwerkende kracht om naar LFS | Opschonen van een te groot geworden repository |
| `git lfs prune` | Verwijdert oude, niet meer gebruikte LFS-objecten uit de lokale cache | Lokale schijfruimte vrijmaken |

## Stappenplan en voorbeeldscript

Installeer `git-lfs` via je pakketbeheerder (`apt`, `brew`, `winget`), activeer de filters en leg de bestandspatronen vast in `.gitattributes`.

```bash change
# 1. Git LFS eenmalig per gebruiker activeren
git lfs install

# 2. Bestandstypen aanwijzen die via LFS opgeslagen moeten worden
git lfs track "*.zip"
git lfs track "*.msi"
git lfs track "docs/assets/*.pdf"

# 3. .gitattributes ALTIJD als eerste committen
git add .gitattributes
git commit -m "chore(lfs): configureer Git LFS voor archieven en installers"

# 4. Daarna het binaire bestand toevoegen en pushen
git add installers/agent-2.4.msi
git commit -m "feat(agent): voeg installer versie 2.4 toe"
git push origin main
```

In `.gitattributes` schrijft Git LFS automatisch regels zoals:

```text
*.zip filter=lfs diff=lfs merge=lfs -text
*.msi filter=lfs diff=lfs merge=lfs -text
docs/assets/*.pdf filter=lfs diff=lfs merge=lfs -text
```

## Voorbeeld

```text output
Tracking "*.zip"
Tracking "*.msi"
Tracking "docs/assets/*.pdf"
Uploading LFS objects: 100% (1/1), 42 MB | 14 MB/s, done.
Enumerating objects: 5, done.
Writing objects: 100% (3/3), 462 bytes | 462.00 KiB/s, done.
```

## Veelvoorkomende fouten

- **`.gitattributes` niet committen of te laat toevoegen**: Als je eerst een `.msi` commit en pas daarna `git lfs track` uitvoert, blijft het originele bestand als gewoon Git-object in de historie zitten. Gebruik dan `git lfs migrate import --include="*.msi"` (let op: dit herschrijft historie).
- **Klonen op een machine zonder `git-lfs`**: Zonder geïnstalleerde `git-lfs` haalt `git clone` alleen de 130-byte tekstpointers op in plaats van de echte binaire bestanden, waardoor installers en scripts corrupt lijken. Installeer `git-lfs` en draai `git lfs pull`.
- **Opslag- en bandbreedtelimieten negeren**: Platforms zoals GitHub en GitLab hanteren quota op LFS-opslag en dataverkeer. Bewaar grote build-artefacten of ISO-images bij voorkeur in een artefact-repository (zoals Artifactory, Azure Artifacts of object storage) in plaats van in Git LFS.
- **LFS-cache laten vollopen op build-servers**: Op CI-runners met veel branches kan `.git/lfs/objects` snel groeien. Voer periodiek `git lfs prune` uit of gebruik `GIT_LFS_SKIP_SMUDGE=1` wanneer een build-stap de binaire bestanden niet nodig heeft.

## Controle achteraf

Controleer of de gecommitte bestanden daadwerkelijk als LFS-pointer zijn opgeslagen en bekijk het actuele cachegebruik.

```bash safe
git lfs ls-files --size
git lfs status
git check-attr filter installers/agent-2.4.msi
```
