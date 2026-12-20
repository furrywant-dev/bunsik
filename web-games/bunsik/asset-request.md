# 에셋 요청서 (ChatGPT에 그대로 붙여넣기용)

## 먼저 알아둘 것

**낱장으로 하나씩 생성하지 마세요.** 캐릭터 15명을 15번 따로 만들면 그림체·머리 크기·선 굵기가 전부 달라져서 한 화면에 못 올립니다.
**아래 4개의 프롬프트를 각각 한 번씩** 돌려서 **시트 4장**을 받으면, 한 장 안의 것들끼리는 스타일이 통일됩니다.

### 공통 규격
- 출력 크기: **1024 x 1024** (ChatGPT 기본)
- 배경: **투명(transparent PNG)**. 투명이 안 되면 **순수 마젠타 `#FF00FF`** 배경으로 받으세요. 제가 코드에서 빼내겠습니다
- 시점: **약간 위에서 내려다보는 정면 3/4 뷰** (Monkey Mart, Stardew Valley 같은 각도). 네 장 모두 같은 각도여야 합니다
- 이미지 안에 **글자·숫자·라벨을 절대 넣지 말 것** (AI가 쓰는 글자는 깨집니다)
- 받은 파일명: `sheet-characters.png`, `sheet-food.png`, `sheet-props.png`, `bg-shop.png`

### 결과가 틀어졌을 때
- 칸 간격이 안 맞으면: "evenly spaced 4x4 grid, each figure centered in its own cell, equal margins" 를 덧붙여 재생성
- 그림체가 섞이면: 마음에 든 시트를 첨부하고 "match this exact art style" 로 다음 시트 요청
- 글자가 들어갔으면: "absolutely no text, no letters, no numbers anywhere" 추가

---

## 프롬프트 1 — 캐릭터 시트

```
A single 1024x1024 sprite sheet on a fully transparent background.
Flat vector cartoon style for a mobile game: thick clean outlines, bold flat
colors, simple shapes, soft cel shading, friendly and readable at small size.
View: three-quarter front view from a slightly elevated angle, as in a
top-down cooking management game.

Arrange exactly 16 characters in an evenly spaced 4x4 grid. Each character is
a full-body standing idle pose, arms slightly away from the body, feet visible,
centered in its own cell with equal margins. All characters must share the same
art style, the same line weight, the same lighting, and the same head size and
scale relative to each other. Absolutely no text, no letters, no numbers, no
labels, no background, no shadows on the ground, no frames or borders.

The 16 characters, in reading order (left to right, top to bottom):

Row 1
1. A cheerful Korean snack-shop owner wearing a white apron over a red shirt,
   rolled-up sleeves, a towel over one shoulder. This is the player character.
2. A young Korean soldier on leave, olive-green military uniform, short hair,
   soft green field cap, calm polite posture.
3. A quiet middle-aged Korean man in a neat grey jacket, hands in pockets,
   gentle reserved expression, warm and dignified.
4. An elderly Korean grandmother, small and slightly stooped, white hair in a
   low bun, floral blouse, soft kind smile.

Row 2
5. A friendly middle-aged Korean man, blue short-sleeved shirt, round belly,
   relaxed everyday expression, a regular customer.
6. A Korean high-school exam student, navy school uniform, round glasses,
   heavy backpack, tired but determined.
7. A Korean office worker in a white dress shirt with a loosened tie and an ID
   badge on a lanyard, checking the time, slightly rushed.
8. A Korean teenager in a navy school uniform, energetic, messy hair,
   one hand raised in a wave.

Row 3
9.  A young Korean woman on a date, soft pink cardigan, long hair, smiling
    warmly, hands clasped.
10. A young Korean man on a date, light blue shirt, neat hair, cheerful.
11. A Korean food-delivery rider, black jacket, helmet on, large insulated
    delivery bag on the back, impatient energetic stance.
12. A foreign tourist, bright yellow jacket, small backpack, camera around the
    neck, sun hat, curious excited expression.

Row 4
13. A grumpy middle-aged Korean man in a dark red shirt, arms crossed tightly,
    deep frown, impatient and difficult.
14. A Korean adult talking loudly on a mobile phone held to the ear, purple
    jacket, mouth open mid-sentence, oblivious.
15. A bald heavyset Korean man in comfortable casual clothes, sly cheeky grin,
    one hand scratching his belly, clearly here for a free meal.
16. A cheerful Korean part-time worker, late teens or early twenties, bright
    yellow t-shirt under a plain white apron, hair tied back, holding a small
    serving tray, eager helpful posture.
```

---

## 프롬프트 2 — 음식과 재료 시트

```
A single 1024x1024 sprite sheet on a fully transparent background.
Exactly the same flat vector cartoon style as the character sheet: thick clean
outlines, bold flat colors, soft cel shading, mobile game art.
View: three-quarter from a slightly elevated angle.

Arrange 16 food and kitchen items in an evenly spaced 4x4 grid, each item
centered in its own cell with equal margins, all at a consistent scale and
lighting. Absolutely no text, no letters, no numbers, no labels, no background.

Row 1
1. A white oval plate of Korean tteokbokki: cylindrical white rice cakes in
   glossy bright red sauce, chopped spring onion on top.
2. A white oval plate of Korean kimbap: six round seaweed rice rolls seen from
   above, colorful vegetable fillings visible.
3. A paper takeaway cup of fish-cake broth with steam.
4. A plate of Korean fried snacks, golden battered twigim.

Row 2
5. A small stack of plain white uncooked rice cake sticks, raw ingredient.
6. One uncut roll of kimbap, raw ingredient.
7. A clear plastic ingredient bin filled with white rice cake sticks.
8. A clear plastic ingredient bin filled with kimbap rolls.

Row 3
9.  An empty clean white oval plate.
10. A stack of three empty white plates.
11. A brown paper takeaway bag with handles, folded closed.
12. A pair of steel Korean chopsticks and a spoon resting together.

Row 4
13. A single gold coin with a simple shine.
14. A small pile of Korean banknotes and coins.
15. A red heart symbol, glossy and rounded.
16. A grey storm cloud symbol with a small lightning bolt, used to show an
    annoyed mood.
```

---

## 프롬프트 3 — 가게 집기 시트

```
A single 1024x1024 sprite sheet on a fully transparent background.
Exactly the same flat vector cartoon style as the previous sheets: thick clean
outlines, bold flat colors, soft cel shading, mobile game art.
View: three-quarter from a slightly elevated angle, consistent across all items.

Arrange 12 objects in an evenly spaced 4x3 grid, each object centered in its own
cell with equal margins and consistent scale. Absolutely no text, no letters,
no numbers, no labels, no background.

Row 1
1. A stainless steel flat griddle pan station for cooking tteokbokki, with a
   low steel rim and a red sauce surface, mounted in a counter unit.
2. A stainless steel preparation counter with a cutting board and a rolling
   mat for making kimbap.
3. A stainless steel kitchen counter unit, empty, used as a serving pass.
4. A takeaway pickup counter unit with a small steel shelf.

Row 2
5. A small square Korean diner table with a worn orange laminate top and a
   steel frame, seen from a three-quarter elevated angle.
6. A single round red plastic diner stool with steel legs.
7. A tall red menu board stand, blank with no text at all, just empty panels.
8. A commercial refrigerated display case with a glass door, empty.

Row 3
9.  A floor-standing self-order kiosk: a tall slim white cabinet with a large
    dark touchscreen tilted slightly back, a glowing blue screen with no text
    on it at all, and a small card reader on the side.
10. A compact countertop payment kiosk: a small dark card terminal on a short
    white stand, with a blank glowing screen and a card slot, no text.
11. A friendly white serving robot: a rounded wheeled base, a slim column with
    two open serving trays, and a small dark screen at the top showing two
    glowing blue dot eyes. No text anywhere.
12. A small green potted plant in a terracotta pot.
```

---

## 프롬프트 4 — 가게 배경

```
A 16:9 illustration of the inside of a small cozy Korean bunsik snack shop,
seen from a slightly elevated three-quarter angle, as a background plate for a
2D top-down cooking management game.

Flat vector cartoon style matching a mobile game: thick clean outlines, bold
flat colors, soft cel shading, warm inviting lighting.

Composition: the kitchen counter area runs along the upper third of the image,
with tiled walls in cream and warm red; the lower two thirds is an open floor
of worn beige tiles where tables will be placed; an entrance doorway with a
hanging fabric curtain sits at the lower right edge.

Leave the floor area mostly empty and uncluttered, because characters, tables
and equipment will be drawn on top of it in the game.

Absolutely no text, no letters, no numbers, no signage lettering, no people,
no furniture in the open floor area.
```

---

## 받은 다음

1. 파일 4개를 `web-games/bunsik/assets/` 안에 위 파일명 그대로 넣어주세요
2. 제가 렌더러를 이미지 기반으로 교체하고, 시트에서 각 칸을 잘라 쓰는 좌표 테이블을 만들겠습니다
3. 캐릭터를 더 늘리고 싶으면 같은 스타일로 시트를 한 장 더 받으면 됩니다

### 용량
PNG 4장이면 압축 후 보통 합계 2~5MB입니다. CrazyGames 모바일 홈 노출 기준(초기 로드 20MB)과 로딩 10초 기준 안에 충분히 들어옵니다. 다만 받은 뒤 실제 용량을 재서, 넘치면 색 수를 줄여 다시 압축하겠습니다.

---
---

# 2차 요청 — 추가된 메뉴·손님·조리대·배경

**중요: 아래 4개를 돌릴 때마다 1차에서 받은 `sheet-characters.png`(또는 음식 시트)를 함께 첨부하고 "match this exact art style"을 넣어주세요.** 그래야 그림체가 안 어긋납니다.

---

## 프롬프트 5 — 추가 음식과 음료 시트

```
Here is the art style to match (attached). Produce a new sheet in exactly the
same style: same thick clean outlines, same bold flat colors, same soft cel
shading, same three-quarter view from a slightly elevated angle, same scale
and lighting.

A single 1024x1024 sprite sheet on a fully transparent background.

Arrange 12 Korean snack-bar items in an evenly spaced 4x3 grid, each item
centered in its own cell with equal margins, all at a consistent scale.
Absolutely no text, no letters, no numbers, no labels, no background.

Row 1
1. Korean ramen served in a shallow yellow aluminum pot, curly noodles in red
   broth, a soft egg and chopped spring onion on top, steam rising.
2. Kimchi fried rice on a white plate: red-orange rice with chopped kimchi,
   a fried egg with a runny yolk on top, sprinkled with seaweed flakes.
3. Steamed Korean sundae on a white plate: dark sliced blood sausage arranged
   in a fan, with a small mound of dipping salt beside it.
4. Korean pork cutlet on a white oval plate: a breaded golden cutlet sliced
   into strips, glossy brown sauce poured over it, shredded cabbage and a
   small scoop of white rice beside it.

Row 2
5. Steamed Korean dumplings in a round bamboo steamer basket with the lid off,
   six plump pleated dumplings inside.
6. Korean bibimbap in a dark stone bowl: white rice topped with neat sections
   of colorful vegetables arranged in a circle, a raw egg yolk in the middle,
   a dab of red gochujang.
7. Korean omurice on a white plate: a smooth yellow omelette blanket over
   rice, a zigzag of red ketchup across the top.
8. Korean spicy pork over rice on a white plate: glossy red stir-fried pork
   slices with onion over a mound of white rice, green onion on top.

Row 3
9.  Korean army stew in a wide shallow metal pot: red bubbling broth with
    sliced sausage, a slice of yellow cheese melting on top, a nest of ramen
    noodles, chopped spring onion, steam rising.
10. A chilled glass bottle of cola with a red label area left completely
    blank and plain, dark liquid, water droplets on the glass.
11. A chilled glass bottle of clear lemon-lime soda with a green label area
    left completely blank and plain, pale liquid, water droplets.
12. A small white side dish of yellow pickled radish cubes.
```

---

## 프롬프트 6 — 추가 손님 4명 시트

```
Here is the art style to match (attached). Produce a new sheet in exactly the
same style: same thick clean outlines, same bold flat colors, same soft cel
shading, same head size and body proportions, same three-quarter front view
from a slightly elevated angle.

A single 1024x1024 sprite sheet on a fully transparent background.

Arrange exactly 4 characters in an evenly spaced 2x2 grid. Each character is
a full-body standing pose, feet visible, centered in its own cell with equal
margins. They must be the same scale as each other and the same scale as the
attached sheet. Absolutely no text, no letters, no numbers, no labels, no
background, no ground shadows, no frames.

Row 1
1. A small Korean child about six years old, caught mid-run with one leg
   forward and arms out for balance, bright sky-blue t-shirt, shorts, messy
   hair, wide open laughing mouth, full of energy.
2. A pregnant Korean woman in her early thirties, visible round belly, soft
   dusty-pink maternity dress, one hand resting on her belly, hair in a low
   bun, calm gentle smile.

Row 2
3. An elderly Korean grandfather, slightly stooped, thin white hair, a short
   sage-green jacket over a shirt, holding a wooden walking cane in one hand,
   kind weathered face.
4. A Korean Buddhist monk, shaved head, loose traditional grey-and-ochre robe
   with one shoulder draped, hands clasped calmly in front, serene expression.
```

---

## 프롬프트 7 — 새 조리대 4종

```
Here is the art style to match (attached). Produce a new sheet in exactly the
same style as the attached equipment: same thick clean outlines, same bold
flat colors, same soft cel shading, same three-quarter view from a slightly
elevated angle, same scale.

A single 1024x1024 sprite sheet on a fully transparent background.

Arrange 4 pieces of commercial kitchen equipment in an evenly spaced 2x2 grid,
each centered in its own cell with equal margins and consistent scale.
Absolutely no text, no letters, no numbers, no labels, no background.

Row 1
1. A stainless steel stock pot station: a wide steel pot of simmering broth
   set into a steel counter unit, blue gas flame visible beneath, light steam
   rising from the pot.
2. A commercial deep fryer station: a steel counter unit with a rectangular
   vat of golden oil set into the top, a wire frying basket with a long
   handle hooked on the rim.

Row 2
3. A steamer station: a steel counter unit with two stacked round bamboo
   steamer baskets on top, lids on, steam escaping from the seams.
4. A glass-front drinks fridge, upright, with three shelves of plain unlabeled
   bottles inside, lit with a cool blue glow.
```

---

## 프롬프트 8 — 새 가게 배경 (현대적·1인석 포함)

```
A 16:9 illustration of the inside of a small modern Korean snack bar, seen
from a slightly elevated three-quarter angle, as a background plate for a 2D
top-down cooking management game.

Flat vector cartoon style matching a mobile game: thick clean outlines, bold
flat colors, soft cel shading. Bright, clean and contemporary — NOT retro,
NOT old-fashioned. Think a well-designed new cafe-style eatery: warm pale oak
wood, off-white walls, large pale matte floor tiles, slim black metal accents,
simple modern pendant lights hanging over the floor, a few green plants.
Soft natural daylight.

Composition:
- Along the top third, a clean stainless steel kitchen counter run against an
  off-white tiled wall, with slim open shelving above it.
- Along the LEFT wall, a narrow wood-topped bar counter for solo diners,
  running vertically down the left edge, with three slim stools tucked under
  it. Leave the stools and counter clearly visible.
- The entrance is at the lower right edge: a modern glass door with a slim
  black frame, daylight coming through.
- The whole middle and lower-right floor area is open, empty pale tile.

Leave that open floor completely clear — no tables, no chairs, no people, no
clutter — because the game draws furniture and characters on top of it.

Absolutely no text, no letters, no numbers, no signage lettering, no people.
```

---

## 프롬프트 9 — 사장 6종과 알바생 6종

```
Here is the art style to match (attached). Produce a new sheet in exactly the
same style: same thick clean outlines, same bold flat colors, same soft cel
shading, same head size and body proportions, same three-quarter front view
from a slightly elevated angle, same scale.

A single 1024x1024 sprite sheet on a fully transparent background.

Arrange exactly 12 characters in an evenly spaced 4x3 grid. Each is a
full-body standing idle pose, arms slightly away from the body, feet visible,
centered in its own cell with equal margins, all at the same scale as each
other and as the attached sheet. Absolutely no text, no letters, no numbers,
no labels, no background, no ground shadows, no frames.

Rows 1 and 2 are the shop owner, six versions of the same role. Every one of
them wears a clean white apron over their clothes with the sleeves rolled up,
and has a towel over one shoulder. Confident, welcoming, ready to work.

Row 1
1. A Korean man in his late twenties, short tidy dark hair, red shirt under
   the apron, bright eager smile.
2. A Korean woman in her late twenties, dark hair in a high ponytail, teal
   shirt under the apron, bright eager smile.
3. A Korean man in his forties, slightly heavier build, short hair, navy
   shirt under the apron, calm assured expression.
4. A Korean woman in her forties, shoulder-length hair tied back, mustard
   shirt under the apron, warm confident expression.

Row 2
5. A Korean man in his sixties, grey hair, slight stoop, olive shirt under
   the apron, kind weathered face.
6. A Korean woman in her sixties, grey hair in a neat low bun, plum shirt
   under the apron, kind weathered face.

Rows 3 is part-time staff. They wear a plain short apron over everyday
clothes, no towel, and each is holding or carrying something light: a serving
tray, a cloth, or nothing at all.

Row 3
7.  A Korean man about twenty, tall and lanky, messy hair, bright yellow
    t-shirt under a short apron, holding a round serving tray.
8.  A Korean woman about twenty, hair in a high ponytail, mint t-shirt under
    a short apron, holding a small notepad.
9.  A Korean man about twenty-five, stocky, short cropped hair, grey t-shirt
    under a short apron, carrying a stack of two plates.
10. A Korean woman about twenty-five, short bob haircut, lavender t-shirt
    under a short apron, wiping her hands on a cloth.
11. A Korean man in his thirties, glasses, neat hair, light blue shirt under
    a short apron, arms relaxed at his sides.
12. A Korean woman in his thirties, hair clipped back, coral t-shirt under a
    short apron, one hand raised in a small wave.
```

---

## 파일 이름

받으신 뒤 `web-games/bunsik/assets/` 에 이 이름으로 넣어주세요.

| 프롬프트 | 파일 이름 |
|---|---|
| 5 | `sheet-food-2.png` |
| 6 | `sheet-characters-2.png` |
| 7 | `sheet-stations.png` |
| 8 | `bg-shop.png` (기존 것을 덮어쓰기) |
| 9 | `sheet-crew.png` |
| 10 | `sheet-characters-happy.png` / `sheet-characters-meh.png` / `sheet-characters-cross.png` |
| 11 | `bg-shop-wood.png` (받음 — 원목 가게) |
| 12 | `bg-shop.png` (기존 것을 덮어쓰기 — 바석만 낮춤) |

---

## 프롬프트 10 — 표정 시트 (기쁨 / 화남)

한 명씩 걷기 프레임을 뽑으면 ChatGPT가 같은 인물을 일관되게 못 그립니다. 그래서 **움직임은 코드가 만들고, 표정만 시트를 통째로 다시 받습니다.**

아래 프롬프트를 **세 번** 돌리고, 대괄호 부분만 바꿔주세요. 세 번 모두 **1차 캐릭터 시트와 추가 손님 4명 시트를 둘 다 첨부**해야 합니다. 손님이 20명으로 늘었으니 한 장에 5열 4행으로 받습니다.

표정은 네 단계입니다. **지금 가진 시트가 "괜찮은 얼굴"이고 그게 가운데**입니다. 위로 한 칸이 기쁨, 아래로 두 칸이 별로와 화남입니다.

| 단계 | 언제 나오나 | 시트 |
|---|---|---|
| 기쁨 | 음식을 막 받았을 때, 넉넉히 기다리고 먹는 중 | 새로 받음 |
| 괜찮음 | 평범하게 기다리는 중 | 이미 있음 |
| 별로 | 기다림이 절반 넘게 깎였을 때 | 새로 받음 |
| 화남 | 거의 다 깎였을 때, 그냥 나갈 때 | 새로 받음 |

```
Two character sheets are attached. Sheet A has 16 characters, sheet B has 4.

Draw ONE new sheet containing all 20 of those characters: the 16 from sheet A
first, in their existing reading order, then the 4 from sheet B. Lay them out
in a 5 across by 4 down grid, reading left to right, top to bottom.

Every character must keep exactly what they already have: the same face shape,
the same hair, the same clothes, the same accessories, the same body
proportions, the same standing pose, the same colours. Match the art style of
the attached sheets exactly.

Change one thing only: each character's FACIAL EXPRESSION.

Make all 20 of them [기쁨: visibly delighted — a bright open smile, raised
cheeks, happy curved eyes, eyebrows lifted] [별로: unimpressed and a little
bored — no smile, a small flat mouth, half-lowered eyelids, eyes looking
slightly away, one eyebrow a touch higher than the other. NOT angry and NOT
sad: just distinctly underwhelmed, the face of somebody who has been waiting a
while and is no longer enjoying it] [화남: visibly annoyed — frowning,
eyebrows lowered and drawn together, a flat or downturned mouth, impatient
narrowed eyes].

Keep it friendly and comic, never frightening or cruel — this is a cheerful
game.

Leave a clear empty gap between every character. No character may touch or
overlap another, and none may touch the edge of the image.

1024x1024, fully transparent background, flat vector cartoon style with thick
clean outlines and soft cel shading. Absolutely no text, no letters, no
numbers, no speech bubbles, no background, no ground shadows, no grid lines,
no frames or boxes around the characters.
```

### 왜 이렇게 쓰는지

**순서는 지켜야 하고, 위치는 안 지켜도 됩니다.** 코드가 표정 시트를 따로 읽어서 자기 좌표를 만들기 때문에, 원본과 픽셀 위치가 달라도 괜찮습니다. 대신 **누가 몇 번째인지**로 이름을 붙이므로 순서가 틀어지면 엉뚱한 사람 얼굴이 됩니다.

**"빈 간격을 두라"가 중요합니다.** 지난번 음식 시트에서 오무라이스와 제육덮밥이 맞닿아서 한 덩어리로 잘렸습니다. 글자·말풍선·격자선을 금지하는 것도 같은 이유입니다 — 그림의 일부로 같이 잘려 들어갑니다.

받으시면 `assets/`에 각각 `sheet-characters-happy.png`, `sheet-characters-meh.png`, `sheet-characters-cross.png` 로 넣어주세요.

**세 장이 다 들어와야 켭니다.** 한 장만 있으면 그 표정만 바뀌고 나머지는 평소 얼굴이라, 아예 표정이 없는 것보다 더 어색해 보입니다.

### 별로인 얼굴이 제일 어렵습니다

기쁨과 화남은 ChatGPT가 잘 그립니다. **"별로"는 슬픈 얼굴이나 약하게 화난 얼굴로 흘러가기 쉽습니다.** 받으시면 그것부터 보세요 — 눈썹이 가운데로 모여 있으면 화난 얼굴이고, 입꼬리가 아래로 처져 있으면 슬픈 얼굴입니다. 둘 다 아니고 **무표정에 가깝되 살짝 시큰둥**해야 맞습니다. 아니면 그 한 장만 다시 돌리시면 됩니다.


---

## 프롬프트 11 — 가게 배경 다시 (따뜻한 분식집)

지금 배경은 스테인리스 쇼룸에 욕실 타일 바닥이라 삭막합니다. 따뜻하고 산뜻한 동네 분식집으로 다시 받습니다.

**현재 배경 `bg-shop.webp` 와 1차 캐릭터 시트를 둘 다 첨부**하세요. 배경만 주면 그림체가 캐릭터와 따로 놉니다.

```
Two images are attached: the inside of a small Korean snack bar, and a sheet of
the characters who work and eat in it.

Draw the same room again, from the same straight-on viewpoint, in exactly the
art style of the character sheet: flat vector cartoon, thick clean outlines,
soft cel shading, no photographic texture.

Change the feeling of the place. The attached room is a stainless-steel
showroom with pale grey bathroom tiles, and it is cold and unwelcoming. Make it
a warm, cheerful, well-loved neighbourhood bunsik shop — the kind somebody's
family has run for twenty years and keeps spotless. Specifically:

- The floor must not read as bathroom tile. Use warm honey-toned wood boards,
  or a soft cream-and-terracotta checker, in inviting colours. It is most of
  the picture, so it carries the mood.
- Warm the whole palette: cream, butter yellow, soft terracotta, warm wood,
  one or two fresh green plants. Keep it bright and clean, never dingy, never
  grey, never neon.
- Keep the back counter equipment, but soften it: warm wood counter fronts, a
  tiled splashback in a cheerful colour, hand-written paper menu strips on the
  wall above it.

The layout must stay exactly where it is, because the game places people on it:

- A long service counter across the back of the room. Its front edge must sit
  43% of the way down the image, and it must run from 17% to 89% of the width.
- A narrow bar counter against the LEFT wall with three single stools along it,
  seats at roughly (11%, 55%), (9%, 70%) and (7%, 84%). The stools must be
  low and ordinary, about the height of a dining chair, not tall bar stools.
- A doorway to the street at the lower right, around (95%, 93%).
- Everything between those is empty floor. Draw no tables, no chairs other
  than the three at the bar, no people, and nothing standing on the floor
  between 30% and 96% of the way down: the game puts its own furniture there
  and anything drawn in that space will have characters walking through it.

Wide landscape image. No text in any language except the paper menu strips on
the back wall, which may be unreadable squiggles. No UI, no frames, no borders,
no watermark, no grid.
```

### 자리가 어긋나면 전부 어긋납니다

게임이 배경 위에 사람을 세웁니다. 아래 위치가 바뀌면 손님이 의자 옆에 앉고 조리대가 허공에 뜹니다. 비율은 이미지 가로·세로 기준입니다.

| 무엇 | 어디 |
|---|---|
| 주방 카운터 앞면 | 위에서 43% |
| 카운터 좌우 범위 | 17% ~ 89% |
| 바 스툴 3개 (왼쪽 벽) | (11%, 55%) (9%, 70%) (7%, 84%) |
| 입구 | (95%, 93%) |
| **비워둬야 할 바닥** | 위에서 30% ~ 96% |

마지막 줄이 가장 중요합니다. **바닥에 테이블·의자·사람을 그리면 안 됩니다** — 게임이 자기 가구를 그 위에 또 올리고, 손님이 그림을 통과해 걸어갑니다.

스툴은 **식탁 의자 높이의 낮고 평범한 의자**로 못박았습니다. 지금 것은 높은 바 스툴이라 앉은 모습이 어정쩡합니다.

받으시면 `bg-shop.png` 로 `assets/` 에 넣어주세요. 넣은 뒤에는 제가 **그림에서 실제 좌표를 다시 재서** `src/sim/layout.js` 를 맞춥니다 — 눈대중으로 찍으면 의자 옆에 떠서 앉습니다.

---

## 프롬프트 12 — 스테인리스 가게의 바석 낮추기

현재 `bg-shop.webp` 는 벽 바 상판이 높고 스툴이 바 체어라, 사람이 앉으면 자세가 어정쩡합니다. 상판과 의자를 식탁 높이로 낮춘 같은 그림이 필요합니다.

**`bg-shop.webp` 와 `bg-shop-wood.webp` 를 둘 다 첨부**하세요. 두 번째 그림이 원하는 바 높이의 본보기입니다.

```
Two images of the same snack bar are attached: a stainless-steel one, and a
warm wooden one.

Redraw the stainless-steel room, keeping its own style, colours and materials
exactly — pale tiles, steel counters, black fittings. Do not make it warmer or
more wooden. Change one thing only.

Its bar along the left wall is too high. The wall ledge is mounted at
standing-bar height and the stools are tall bar chairs, so anyone sitting
there looks perched. Lower the ledge and replace the tall stools with three
low ordinary stools, the height of a dining chair, exactly as high as the
stools in the wooden picture. Keep them steel-and-black to match the room
they are in; only the height changes.

Keep all three stools in the same positions along the wall, at roughly
(11%, 55%), (9%, 70%) and (7%, 84%) of the image. Keep the back counter,
its equipment and the doorway exactly where they are.

Draw no tables, no chairs other than the three at the bar, no people, and
nothing standing on the floor between 30% and 96% of the way down the image.

Wide landscape image. No text, no UI, no frames, no borders, no watermark.
```

받으시면 `bg-shop.png` 로 덮어써 주세요. 제가 스툴 좌표를 다시 재서 `src/data/looks.js` 의 `steel.bar` 를 맞춥니다.

---

## 프롬프트 13 — 재료통 11종 시트

조리대 바로 뒤에 놓이는 재료통입니다. 떡과 김밥 두 개는 이미 `sheet-food.webp` 안에 있고, 나머지 11개가 아직 색칠한 네모로 그려집니다.

**`sheet-food.webp` 를 반드시 첨부**하세요. 그 안의 떡 재료통·김밥 재료통이 맞춰야 할 본보기입니다 — 뚜껑 덮인 투명 플라스틱 통에 재료가 담긴 모습, 위에서 살짝 내려다본 각도.

```
Here is the art style to match (attached). Two of the containers on that sheet
are the exact reference: a clear plastic storage tub with a lid, drawn from a
three-quarter view slightly above, thick dark outline, the ingredient visible
through the clear walls. Match them exactly — same tub, same lid, same
outline weight, same colours and cel shading, same angle, same scale.

A single 1024x1024 sprite sheet on a fully transparent background.

Eleven identical clear plastic tubs, each holding a different ingredient.
Rows 1 and 2 hold four tubs each, row 3 holds three tubs placed under the
first three of the row above. Every tub is centred in its own cell, all at
one consistent size, with equal margins. Draw only the eleven tubs.
Absolutely no text, no letters, no numbers, no labels, no logos,
no background, no shadows on the ground.

Row 1
1. Blocks of dried instant ramen noodles, pale wavy noodle bricks stacked
   flat, four or five of them.
2. Raw white pleated dumplings packed in neat rows.
3. A dark coiled Korean blood sausage, thick glossy rings filling the tub.
4. Chopped red cabbage kimchi, wet and glossy, deep red-orange.

Row 2
5. Prepared vegetable toppings for bibimbap, laid in separate coloured
   strips: orange carrot, green spinach, pale bean sprouts, brown mushroom.
6. Raw breaded pork cutlets stacked flat, pale golden crumb coating.
7. Whole white eggs resting on a bed of cooked white rice.
8. Raw sliced pork belly, pink meat with white fat layers, laid in rows.

Row 3
9.  Army-stew ingredients together: sliced pink sausage, cubed luncheon meat
    and a folded slice of yellow processed cheese.
10. Chilled glass bottles of cola standing upright, dark liquid, the label
    area left completely blank and plain.
11. Chilled glass bottles of clear lemon-lime soda standing upright, pale
    liquid, the label area left completely blank and plain.
```

받으시면 `sheet-bins.png` 로 `assets/` 에 넣어주세요. 배경이 **투명**이어야 합니다 — 흰 배경이면 통마다 흰 네모가 따라붙습니다.

넣은 뒤 제가 하는 일: `python tools/slice-sheet.py assets/sheet-bins.webp 4` 로 통 11개의 위치를 재서 `src/data/sprites.js` 의 `BIN_ART` 에 연결합니다. 좌표는 눈대중으로 찍지 않습니다.

---

## 프롬프트 14 — 앉은 손님 시트 (무표정 1장)

지금 앉은 손님은 서 있는 그림의 다리를 짧게 눌러서 만든 것입니다. 허리가
의자에 닿고 다리가 앞으로 내려오니 예전처럼 상반신만 바닥에 박힌 모양은
아니지만, 무릎이 앞으로 꺾인 진짜 앉은 자세는 아닙니다.

**첨부**: `assets/sheet-characters.webp` 와 `assets/sheet-characters-2.webp`
두 장을 **모두** 첨부해야 그림체와 인물이 맞습니다.

```
The two attached sheets are the exact reference: the same cast, the same
chibi proportions, the same thick dark outline, the same cel shading,
the same front three-quarter view from slightly above, the same neutral
expressions. Match them exactly.

A single 1254x1254 sprite sheet on a fully transparent background.

Redraw twenty of these characters seated: hips down, thighs coming
towards the viewer and foreshortened, knees bent, lower legs dropping
straight to the floor, hands resting on the lap. No chair, no stool, no
table, no food — the character alone. Each character centred in its own
cell, the whole figure inside its cell, all twenty at one consistent
size, with equal margins.

Five columns and four rows, in this exact order.

Row 1
1. The shopkeeper in the red shirt and white apron.
2. The soldier in camouflage and a green beret.
3. The middle-aged man in the grey zip jacket.
4. The old woman in the pink flowered blouse.
5. The heavy-set man in the blue short-sleeved shirt.

Row 2
6.  The schoolboy with round glasses and a book-filled backpack.
7.  The office worker in a white shirt with a lanyard and a shoulder bag.
8.  The schoolboy in the navy blazer with one arm raised.
9.  The young woman with long brown hair in a pink cardigan.
10. The young man in the light blue shirt.

Row 3
11. The delivery rider in a black helmet with a red delivery box.
12. The blonde tourist in a straw hat with a camera.
13. The scowling man in the dark red shirt with folded arms.
14. The woman in the purple jacket on her phone.
15. The bald heavy-set man in the black t-shirt.

Row 4
16. The part-timer in the white apron with a ponytail.
17. The small boy in the blue t-shirt.
18. The pregnant woman in the pink dress.
19. The old man with the walking stick.
20. The monk in grey robes with a yellow sash.

Absolutely no text, no letters, no numbers, no labels, no logos,
no background, no shadows on the ground.
```

받으시면 `sheet-people-seated.png` 로 `assets/` 에 넣어주세요. 배경이
**투명**이어야 합니다 — 흰 배경이면 사람마다 흰 네모가 따라붙습니다.

넣은 뒤 제가 하는 일: `python tools/slice-sheet.py assets/sheet-people-seated.webp 5`
로 20명의 위치를 재서 `src/data/sprites.js` 에 앉은 그림표를 만들고,
`src/render/character.js` 가 앉은 사람에게는 그 그림을 쓰게 바꿉니다. 지금의
다리 눌러 그리기는 그림이 아직 없을 때의 대비책으로 남겨둡니다.

### 표정 문제 — 먼저 1장만 받으면 되는 이유

앉은 손님의 표정은 **지금 이 게임에서 가장 많이 쓰이는 표정**입니다. 기다리는
동안 인내심이 닳으면서 웃음 → 심드렁 → 화남으로 바뀌는데, 그게 바로 앉아
있을 때입니다. 그런데 표정은 `sheet-characters-happy / meh / cross` 세 장에
**전신 그림으로** 따로 그려져 있습니다. 앉은 그림이 무표정 1장뿐이면 앉은
손님은 표정이 멈춥니다.

● 먼저 무표정 1장만 받습니다.
● 제가 앉은 몸 위에 기존 표정 시트의 **얼굴만 얹는** 방법을 시험합니다.
● 머리 크기·위치가 맞아 자연스러우면 1장으로 끝납니다.
● 어색하면 같은 프롬프트에 `happy / meh / cross` 표정을 지정해 3장을 더
  받습니다(총 4장, 용량 약 1.6MB 추가 — 현재 4.3MB / 한도 20MB라 여유 있음).

---

## 프롬프트 15 — 앉은 손님 표정 3장 (웃음 / 심드렁 / 화남) — 받음

받은 그림: `assets/sheet-people-seated-happy.webp`,
`-meh.webp`, `-cross.webp`. 세 장 모두 무표정 시트와 같은 배율·같은 착석선으로
맞아서 상수를 따로 두지 않았습니다(무표정 0.78 기준, 세 장의 실측 착석선
0.783 / 0.779 / 0.792 — 화면에서 1픽셀 미만).

앉은 그림 1장이 들어가면서 앉은 손님의 **표정이 멈췄습니다**. 표정은
`sheet-characters-happy / meh / cross` 세 장에 **서 있는 전신 그림으로**
그려져 있어서, 앉은 사람에게 쓰면 다시 일어서 버립니다.

지금은 인내심 막대가 그 몫을 대신하고 있습니다. 얼굴까지 돌려놓으려면 앉은
그림을 표정별로 3장 더 받아야 합니다.

**첨부**: `assets/sheet-people-seated.webp`(방금 만든 앉은 시트)와, 표정 참고용으로
해당 표정 시트 1장. 세 번 각각 다른 표정 시트를 붙입니다.

아래에서 `<MOOD>` 자리에 표정 설명을 바꿔 넣어 **세 번** 요청하세요.

● 1회차 — 첨부 `sheet-characters-happy.webp`,
  `<MOOD>` → `beaming, eyes closed or crescent-shaped, open happy smile`
● 2회차 — 첨부 `sheet-characters-meh.webp`,
  `<MOOD>` → `flat and unimpressed, half-closed eyes, mouth a straight line`
● 3회차 — 첨부 `sheet-characters-cross.webp`,
  `<MOOD>` → `annoyed, eyebrows down, mouth turned down or gritted`

```
The first attached sheet is the exact reference for the pose, the size,
the cell layout and the order. The second attached sheet is the exact
reference for the faces. Match both.

A single 1254x1254 sprite sheet on a fully transparent background.

Redraw every character of the first sheet in the same cell, at the same
size, in the same seated pose, with one change: the face. Every face
becomes <MOOD>, in the style the second sheet draws that expression in.
Nothing else changes — same clothes, same props, same hands, same legs,
same outline, same colours.

Absolutely no text, no letters, no numbers, no labels, no logos,
no background, no shadows on the ground.
```

받으시면 `sheet-people-seated-happy.png`, `-meh.png`, `-cross.png` 로 `assets/`
에 넣어주세요. 배경이 **투명**이어야 합니다.

용량은 3장 합쳐 약 1.2MB 늘어납니다. 현재 5.0MB / CrazyGames 한도 20MB라
여유 있습니다.

---

## 프롬프트 16 — 벽 메뉴판의 영어판 (배경 6장)

영어로 들어온 사람의 첫 화면에 한글 열 글자(떡볶이·순대·오뎅…)가 그대로 보입니다. 이 명패는 배경 그림 안에 그려져 있어서 코드로는 못 바꿉니다.

바꿔야 할 것은 벽 명패 열 칸뿐이고, 방의 나머지는 한 픽셀도 달라지면 안 됩니다. 바닥선·창구 위치·카운터 높이가 전부 그 그림 기준으로 측정돼 있어서, 방이 다시 그려지면 좌표가 전부 어긋납니다.

**한 번에 한 장씩, 여섯 번 요청**하세요. 매번 해당 파일 하나만 첨부합니다.

- `bg-shop-wood-small.webp`
- `bg-shop-wood-mid.webp`
- `bg-shop-wood-large.webp`
- `bg-shop-steel-small.webp`
- `bg-shop-steel-mid.webp`
- `bg-shop-steel-large.webp`

재어 둔 값(10평 원목 기준): 명패 열 칸은 가로 336~1600px, 세로 247~326px 자리에 있고, 한 칸이 가로 약 110px · 세로 80px입니다. 영어 단어는 한글 두세 글자보다 훨씬 길어서 글자 크기를 칸마다 달리 잡아야 하고, 두 칸은 두 줄로 앉혀야 합니다.

```
A picture of a Korean snack bar is attached.

Change one thing only: the row of ten small sign plaques on the back wall.
Everything else in the room must come back exactly as it is — the awning, the
hanging lamp, the wall shelves, the counter and its panels, the serving hatch,
the window, the doorway, the floor, the wall colour, the light falling across
it. Do not re-stage it, do not re-light it, do not re-crop it, do not restyle
it, do not move the camera.

Each plaque keeps its own position, size, shape, rounded border, fill colour,
drop shadow and the way the light sits on it. Only the lettering inside
changes. Replace the Korean word on each plaque, left to right, with:

  1  Tteokbokki
  2  Sundae
  3  Fish Cake
  4  Fritters
  5  Ramen
  6  Chewy Noodles
  7  Bibimbap
  8  Dumplings
  9  Kimbap
  10 Drinks

Set them in the same bold, slightly rounded hand-painted sign lettering, in
the same dark brown the Korean was, with the same soft highlight. English
words are much longer than two or three Korean characters, so let the type
size differ from plaque to plaque: each word should fill its own plaque with a
small even margin on all four sides, and no word may overflow its plaque or
touch its border. Set "Fish Cake" and "Chewy Noodles" on two lines, centred.

Spell every word exactly as written above. No other text anywhere in the
picture.

Return the whole room, same framing, 1920 x 1080. No watermark, no border,
no frame.
```

받으시면 `web-games/bunsik/store/` 아무 데나 두고 파일 이름만 알려 주세요. 방이 미세하게 달라져도 괜찮게, 제가 명패 띠만 잘라내 투명 오버레이로 저장하고 영어일 때만 그 위에 덮어 그리겠습니다. 배경 파일 자체는 건드리지 않으므로 좌표도 용량도 그대로입니다.
