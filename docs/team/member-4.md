\# Member 4: Esse Mahamoud Esse

\- Student ID:19678

\- GitHub username:ciize-mahamuud

\- Role: Database, data and deployment

\- In the Milestone 2 demo I present: Refreshing Atlas while Member 5 adds, changes and deletes a dish



\## Files I can explain

\- server/src/models/MenuItem.js: 

\- server/src/utils/money.js: 

\- server/src/config/db.js: 



\## My answers



\### What fields does a dish have, and which are required?

- A dish has 11 fields, and required is restaurant, categoryId, name and priceCents.



\### Why is the price saved as `priceCents` and not as dollars?
- Because computers can make tiny mistakes with decimal numbers, while whole numbers of cents add up exactly,So a $5.00 dish is saved as priceCents: 500, and the app divides by 100 only to show the price.





\### Why is a deleted dish still in Atlas with `isDeleted: true`?
- to know that this dish was used to be in the list and we can add it to the analysis of the dishes that has been deleted from the menu to see if there's problem we could fix

