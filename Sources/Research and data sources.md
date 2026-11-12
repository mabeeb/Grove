# Research and Data Sources

Workout App · 9 Nov 2026 · what to download next, and why · links found by web search on 9 Nov 2026; check each one before relying on it

Save the PDFs into this `Sources` folder and I'll read them and update the rules. Licences matter: guidelines can be read and followed freely, but their text and images can't be copied into the app without permission.

## Guidelines for the equipment and age rules

| Source | Where | What it's for |
| --- | --- | --- |
| **Youth resistance training: the 2014 International Consensus** (Lloyd et al., BJSM 48(7):498–505) | [PubMed](https://pubmed.ncbi.nlm.nih.gov/24055781/) · [university repository](https://pure.southwales.ac.uk/en/publications/position-statement-on-youth-resistance-training-the-2014-internat/) | Teen equipment rules (section 4 of `Home equipment and new features`): technique first, supervision, loads |
| **Resistance training for older adults: NSCA position statement** (Fragala et al., 2019, JSCR 33(8)) | [NSCA page](https://www.nsca.com/about-us/position-statements/resistance-training-for-older-adults/) · [a university-hosted PDF](https://is.muni.cz/el/fsps/podzim2020/e057/um/Resistance_Training_for_Older_Adults__Position.1.pdf?kod=bk2240) (unofficial copy: check it against DOI 10.1519/JSC.0000000000003230) | 65+ equipment caps; machines for frail beginners in the 1.1 gym plans |
| **ACSM position stand: progression models in resistance training** (2009, MSSE 41(3):687–708) | [PubMed](https://pubmed.ncbi.nlm.nih.gov/19204579/) · [a university-hosted PDF](https://sfu.ca/~ryand/kin343/ACSMresistance.pdf) (unofficial copy) | Rep ranges, rest, how and when load goes up (section 3) |
| **2019 Canadian guideline for physical activity throughout pregnancy** (Mottola et al., BJSM 52(21)) | [BJSM full text](https://bjsm.bmj.com/content/52/21/1339) · [CSEP summary](https://csepguidelines.ca/?p=1037) · [government PDF](https://www.gov.nl.ca/tcar/files/Canadian-Guideline-for-Physical-Activity-Throughout-Pregnancy.pdf) | Pregnancy load levels P1 and P2 (section 4.1) |
| **ACOG Committee Opinion 804** (2020): exercise in pregnancy and after birth | [acog.org](https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2020/04/physical-activity-and-exercise-during-pregnancy-and-the-postpartum-period) | Pregnancy warning signs and limits (still to download) |
| **Otago Exercise Program manual** (UNC, April 2024) | [PDF](https://www.med.unc.edu/aging/cgwep/wp-content/uploads/sites/865/2024/04/Otago-Guide-for-PT_April-2024-update.pdf) | Older-adult strength and balance moves (still to download) |
| **2024 Adult Compendium of Physical Activities** | [pacompendium.com](https://pacompendium.com/adult-compendium/) · [open-access paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC10818145/) | Effort values (METs) for walking, jogging and home activities: helps check that Gentle cardio and rest-day walks really are light. An Older Adult Compendium exists too. |
| **Nigeria Data Protection Act 2023** | [PDF](https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf) | Teen accounts, health data, and the 2.0 AI-data consent (still to download) |

The WHO 2020 guidelines and PAR-Q+ are already in this folder.

## Exercise data for growing the library

| Dataset | Where | Notes |
| --- | --- | --- |
| **free-exercise-db** (already here) | `free-exercise-db exercises.json` | 876 exercises, public domain. The shortlist in `Exercise library/Library expansion candidates.md` comes from it. |
| **wger exercise database** | [wger on PyPI](https://pypi.org/project/wger/) · [an open exercise list built from wger](https://github.com/exercemus/exercises) | Open-source exercise data in several languages. The data is Creative Commons Attribution-ShareAlike, so you must credit the authors, and some exercises have their own licence: check each one. |
| **megaGym dataset** (about 2,900 gym exercises with body part, equipment and level) | [Hugging Face mirror](https://huggingface.co/datasets/mustafa-syed12/megaGymDataset) | Useful to cross-check names and levels for 1.1. A scraped dataset of unclear quality, so don't copy its text into the app. |
| **exercises-dataset** (about 1,300 exercises with body part and equipment) | [GitHub](https://github.com/hasaneyldrm/exercises-dataset) | Check the licence on its images before using any. |
| ExerciseDB API (GIFs) | [terms of use](https://exercisedb.notion.site/ExerciseDB-API-Terms-of-Use-226983b728ca8090bf7be79564e4b356) | **Not recommended:** a paid, revocable licence, and storing the files is restricted. |

You don't need workout datasets to test the decision model. The model is rule-based, so test people plus a trainer's reference plans test it better (`Home equipment and new features`, section 12).

## Animation tools

| Tool | Free? | Good for | Watch out |
| --- | --- | --- | --- |
| **Mixamo** (Adobe) + **Blender** | Free | Accurate 3D exercise loops you control fully | Takes time; most exercises need hand animation |
| **Kling** | About 66 credits a day | Fast tries at short clips | Watermark; free plan is non-commercial; check form |
| Hailuo, PixVerse, Google Veo (Flow) | Small free tiers | The same | The same |

Free-tier limits change often. These numbers come from 2026 comparison sites, so check each vendor's pricing page:
- [Mixamo licensing FAQ](https://community.adobe.com/questions-696/mixamo-faq-licensing-royalties-ownership-eula-and-tos-589400)
- [Mixamo alternatives guide](https://app.cinevva.com/guides/free-character-animations-rigging)
- [free AI video tiers compared](https://whichoneisreal.com/compare/best-free-ai-video/)
- [another comparison](https://www.rescroll.ai/blog/best-free-ai-video-generators-2026)
