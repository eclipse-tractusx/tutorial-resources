```mermaid
%%{init: {"flowchart": {"rankSpacing": 40, "nodeSpacing": 24}}}%%
flowchart LR
    S1["<b>1 · Learn with a Hello World</b><br/>No AI, no handout yet.<br/>TestLab on your laptop<br/>against the hello service."]
    S2["<b>2 · Test your product against its mock</b><br/>With AI, from your handout.<br/>Against a WireMock that<br/>answers like your product."]
    S3["<b>3 · Run it against the real product</b><br/>The same test, in the<br/>developer toolbox in<br/>GitHub Actions. Then<br/>your pull request."]
    S1 -- "show it green and red:<br/>you get your handout" --> S2
    S2 -- "same test,<br/>only the addresses change" --> S3
```
