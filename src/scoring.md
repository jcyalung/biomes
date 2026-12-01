# Scoring

# Structures
## Tree
- A brown token by itself is worth 0 points.
- A green token by itself is worth 1 point.
- A tree of length 2 is worth 3 points.
- A tree of length 3 is worth 7 points.


## Building
- If a building is surrounded by at least 3 tokens of different colors (out of the 6 available), that building is worth 5 points.
    - Only consider the top token of each space.
- If the above criteria is not met, a building is worth 0 points.

## Mountain
- A mountain with no adjacent mountains is worth 0 points.
- If a mountain is connected to adjacent mountains, it becomes a mountain range, and all mountains are worth the following:
    - Length 1: 1 point.
    - Length 2: 3 points.
    - Length 3: 7 points.

## River
- Length 1: 0 points.
- Length 2: 2 points.
- Length 3: 5 points.
- Length 4: 8 points.
- Length 5: 11 points.
- Length 6: 15 points.
- Tokens that extend the river past length 6 add 4 points each. (ex. Length 7 is 19 points, Length 8 is 23 points)

## Field
- A field is worth 5 points.