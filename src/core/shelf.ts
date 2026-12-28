/* The rest of the store: 84 more products, beside the 16 that came with the design. Prices are illustrative, in rupees.
   The drawings use the same 64 by 64 grid and five flat shapes as the first 16. */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Art = Record<"a" | "af" | "b" | "bf" | "c" | "cf" | "d" | "df" | "e" | "ef", string>;
type Kit = { bag: any; box: any; bottle: any; ci: (x: number, y: number, r: number) => string };
const art = (a: string, af: string, b: string, bf: string, c = "", cf = "none", d = "", df = "none", e = "", ef = "none"): Art => ({ a, af, b, bf, c, cf, d, df, e, ef });

/** [id, name, short name, Hindi, pack size, unit, rupees, stock, drawing, words for it] */
type Row = [string, string, string, string, number, string, number, number, Art, string];

export function shelf({ bag, box, bottle, ci }: Kit): Row[] {
  const round = (c: string, s: string, leaf = "#3B8D3F", shine = "#FFFFFF66") => art(ci(32, 37, 20), c, "M45 21a21 21 0 0 1-22 35a24 24 0 0 0 22-35z", s, "M32 20c0-7 4-12 11-13-1 7-4 12-11 13z", leaf, ci(24, 31, 3.4), shine, "M31 12h2v9h-2z", "#6B4B16");
  const root = (c: string, s: string) => art("M12 54c-2-2 0-8 4-14l20-24c5-5 15 4 11 11L24 48c-5 4-10 8-12 6z", c, "M47 27L24 48c-5 4-10 8-12 6 9-4 27-20 33-32 2 1 3 3 2 5z", s, "M41 19c0-7 4-12 11-13-1 4-2 7-4 9 3-1 6-1 9 1-3 5-9 7-14 6z", "#3F8F3C");
  const pods = (c: string, s: string) => art("M13 14c9 3 16 14 17 38-11-7-18-22-17-38z", c, "M31 8c8 6 12 22 9 46-10-9-13-29-9-46z", s, "M49 14c5 9 4 23-4 38-4-13-3-28 4-38z", c, "M12 10h4v6h-4zM30 5h4v6h-4zM48 10h4v6h-4z", "#4E6B2A");
  const leaves = (c: string, s: string) => art("M32 58c-2-14-12-16-16-28-2-8 4-14 8-12 4-11 14-11 18 0 5-1 8 6 6 13-4 11-13 13-16 27z", c, "M32 58c3-14 12-16 16-27 2-7-1-14-6-13-2-6-6-9-10-9z", s, "M31 20h2v38h-2zM32 36l-9-8 1-2 9 8zM32 36l9-8-1-2-9 8z", "#E4F0D2");
  const pepper = (c: string, s: string) => art("M32 20c-5-4-17-3-19 8-2 11 2 24 8 28 4 2 7 0 11 0s7 2 11 0c6-4 10-17 8-28-2-11-14-12-19-8z", c, "M44 17c5 2 7 5 7.500 11 1 11-3.500 24-9.500 28-2 1-4 .8-6 .5 7-6 11-22 8-39.500z M25 22c-3 9-3 22 0 33h1.800c-2.800-11-2.800-24 0-33z M37 22c2.500 9 2.500 22 0 33h1.800c2.500-11 2.500-24 0-33z", s, "M18.500 27c-1.800 3-1.800 8-.8 12 1 .6 2.300 0 2.300-1-.6-4 0-8 1-11 .2-1-1.800-1-2.500 0z", "#FFFFFF88", "M23 21c3-4 15-4 18 0-5 2-13 2-18 0z M30 19c0-5-1-8-4-10l4-2c4 3 5 7 5 12z", "#2A5E26");
  const head = (leaf: string, c: string, s: string) => art(ci(32, 36, 22), leaf, ci(22, 28, 9) + ci(42, 28, 9) + ci(32, 22, 10) + ci(32, 34, 10), c, ci(27, 31, 4) + ci(38, 32, 4) + ci(32, 22, 4), s, "M10 38c4 12 12 18 22 20-6-4-12-10-14-20z", "#2F6F31", "M54 38c-4 12-12 18-22 20 6-4 12-10 14-20z", "#2F6F31");
  const cluster = (c: string, s: string, top: string) => art(ci(22, 28, 7) + ci(34, 28, 7) + ci(45, 29, 7) + ci(28, 39, 7) + ci(40, 40, 7) + ci(34, 50, 7), c, ci(36, 30, 3) + ci(47, 31, 3) + ci(30, 41, 3) + ci(42, 42, 3) + ci(36, 52, 3), s, "M31 8h3v14h-3zM34 14c4-5 9-6 14-4-3 5-8 7-14 6z", top);
  const nuts = (c: string, s: string) => art("M12 34c4-10 14-12 18-4 3 8-4 18-12 16-5-1-8-6-6-12z", c, "M34 24c6-8 16-6 18 2 1 8-8 16-15 13-5-2-7-9-3-15z", c, "M30 48c5-7 15-6 17 1 0 6-8 11-14 8-3-2-5-5-3-9z", s, "M17 38c2-5 6-7 9-6-1 5-4 9-8 9zM39 28c3-4 7-5 9-3-1 5-5 8-9 7z", s);
  const jar = (c: string, s: string, lid: string, label = "#FFFFFF") => art("M16 20h32v34a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z", c, "M42 20h6v34a4 4 0 0 1-4 4h-5a3 3 0 0 0 3-3z", s, "M18 8h28v12H18z", lid, "M16 30h32v16H16z", label, "M24 36h16v4H24z", s);
  const pouch = (c: string, s: string, mark = "#FFFFFF") => art("M13 12h38l3 44a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2z", c, "M45 12h6l3 44a2 2 0 0 1-2 2h-6z", s, "M12 8h40v7H12z", s, ci(31, 36, 11), mark, ci(27, 34, 3) + ci(35, 34, 3) + ci(31, 41, 3), c);
  const bar = (c: string, s: string, m: string) => art("M8 24h48v22a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z", c, "M8 42h48v4a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z", s, "M8 24l6-8h36l6 8z", m, "M18 30h28v6H18z", "#FFFFFF");
  const tube = (c: string, s: string, cap: string) => art("M14 12h36l-6 34H20z", c, "M42 12h8l-6 34h-6z", s, "M22 46h20v12H22z", cap, "M19 20h26l-2 12H21z", "#FFFFFF", "M24 25h16v3H24z", s);
  const same = art("", "none", "", "none"); // A small pack has the drawing of the big one. See SMALLER.
  const egg = (x: number, y: number) => `M${x} ${y - 11}c5 0 9 8 9 13a9 9 0 0 1-18 0c0-5 4-13 9-13z`;
  const eggs = art(egg(21, 25) + egg(43, 25) + egg(32, 22), "#F6E3C8", "M41 15c6 2 9 9 9 14a8 8 0 0 1-8 7c6-6 5-15-1-21z", "#E3C49B", "M8 34h48l-5 20a4 4 0 0 1-4 3H17a4 4 0 0 1-4-3z", "#8E9AA8", "M8 34h48l-1 5H9z", "#A9B4C0", ci(21, 47, 4) + ci(32, 47, 4) + ci(43, 47, 4), "#727E8C");
  const leg = art("M20 12c12-8 30 2 30 18 0 12-9 18-18 17-5 0-7 2-10 5l-6-6c3-3 4-5 3-10-3-9-6-18 1-24z", "#D98B4A", "M43 14c8 7 9 20 2 27-4 5-9 7-14 6 13-4 18-19 12-33z", "#B4662A", "M16 46l6 6-6 6a4.500 4.500 0 0 1-7-2 4.500 4.500 0 0 1-2-7z", "#F7EFDF", "M25 16c5-3 11-1 14 2-5-1-10 0-13 3-2 1-3-3-1-5z", "#F0B27C");
  const chop = art("M14 30c0-12 12-20 24-18 10 2 15 11 12 20-3 10-14 11-21 15-8 4-15-6-15-17z", "#C2483F", "M47 20c5 6 4 15-2 19-6 4-12 5-17 8 9-1 23-5 24-15 0-5-2-9-5-12z", "#972F29", "M22 30c0-6 6-10 12-9 5 1 7 5 5 9-2 5-7 5-10 7-4 2-7-2-7-7z", "#E98C80", ci(31, 28, 5), "#FBF3E6", ci(31, 28, 2), "#D9B9A6");
  const fish = art("M6 33c8-14 26-17 38-3l12-10c1 8 1 17 0 26L44 36C32 50 14 47 6 33z", "#6FA3C0", "M8 36c9 11 25 12 36 0l12 10c-1-3-1-6-1-8l-11-6C33 41 19 43 8 36z", "#4C7F9D", "M22 21c5-6 12-7 17-5-1 4-2 7-2 9-4-3-10-4-15-4z", "#4C7F9D", ci(16, 31, 2.600), "#1E2B36", "M24 26c3 4 3 9 0 13M31 25c3 4 3 11 0 15", "none");
  const prawn = art("M46 14C28 6 10 18 11 35c1 13 12 21 24 19l1-9c-8 1-14-3-15-10-1-10 9-17 21-13z", "#F08E6B", "M36 45l-1 9c6 1 11 0 15-4l-6-4 7-3c-4-1-9 0-15 2z", "#D2633F", "M22 18l5 8M15 26l8 5M12 37l9-2M17 47l7-5", "none", ci(40, 17, 2), "#1E2B36", "M46 14c5 0 9-2 12-6-1 7-6 12-14 12z", "#D2633F");
  return [
    // Vegetables
    ["bhindi", "Bhindi", "bhindi", "भिंडी", 250, "g", 30, 20, pods("#5FA845", "#3F8230"), "bhindi, bhendi, okra, ladies finger, lady finger, भिंडी, भिन्डी, ओकरा"],
    ["cauliflower", "Cauliflower", "cauliflower", "फूलगोभी", 1, "pieces", 40, 15, head("#5E9C3F", "#FBF7EA", "#E4DCC0"), "cauliflower, gobhi, gobi, phool gobhi, phoolgobhi, ful gobi, गोभी, फूलगोभी, फूल गोभी"],
    ["cabbage", "Cabbage", "cabbage", "पत्तागोभी", 1, "pieces", 35, 15, head("#7DB95A", "#B9DC94", "#94C46D"), "cabbage, patta gobhi, pattagobhi, patta gobi, band gobhi, पत्ता गोभी, पत्तागोभी, बंद गोभी, बंदगोभी"],
    ["carrot", "Carrots", "carrots", "गाजर", 500, "g", 35, 20, root("#EF7F2B", "#C95E14"), "carrot, carrots, gajar, gaajar, गाजर, कैरट"],
    ["peas", "Green peas", "peas", "मटर", 500, "g", 50, 20, pods("#77B944", "#558F2C"), "peas, green peas, matar, mutter, mattar, मटर"],
    ["capsicum", "Capsicum", "capsicum", "शिमला मिर्च", 250, "g", 28, 20, pepper("#4C9A3D", "#33752A"), "capsicum, shimla mirch, simla mirch, bell pepper, शिमला मिर्च, कैप्सिकम"],
    ["chilli", "Green chillies", "chillies", "हरी मिर्च", 100, "g", 12, 25, pods("#3E9B3A", "#2A7428"), "green chilli, green chillies, green chili, chilli, chillies, hari mirch, hari mirchi, mirch, mirchi, हरी मिर्च, मिर्च, मिर्ची"],
    ["ginger", "Ginger", "ginger", "अदरक", 100, "g", 18, 25, nuts("#D6B07A", "#AE8448"), "ginger, adrak, adarak, अदरक, जिंजर"],
    ["garlic", "Garlic", "garlic", "लहसुन", 100, "g", 25, 25, art("M32 8c2 10 18 14 18 30 0 12-8 18-18 18s-18-6-18-18C14 22 30 18 32 8z", "#F6F1E6", "M32 8c2 10 18 14 18 30 0 12-8 18-18 18 8-6 9-12 9-20 0-12-8-18-9-28z", "#DCD2BC", "M31 16c-6 10-8 16-8 24 0 7 3 12 6 15-6-2-10-8-10-16 0-10 8-14 12-23z", "#E9E0CC"), "garlic, lahsun, lehsun, lasun, lahsoon, लहसुन, गार्लिक"],
    ["lemon", "Lemons", "lemons", "नींबू", 4, "pieces", 20, 25, round("#F4D23C", "#D3A916"), "lemon, lemons, nimbu, neebu, nimboo, neembu, नींबू, निंबू, लेमन"],
    ["spinach", "Spinach", "spinach", "पालक", 250, "g", 20, 20, leaves("#4E9A41", "#36762E"), "spinach, palak, paalak, पालक"],
    ["methi", "Methi", "methi", "मेथी", 250, "g", 22, 20, leaves("#6AAE4A", "#478A32"), "methi, fenugreek, मेथी"],
    ["brinjal", "Brinjal", "brinjal", "बैंगन", 500, "g", 32, 20, root("#6B3F8F", "#4C2A69"), "brinjal, baingan, baigan, bengan, eggplant, aubergine, बैंगन, बैगन"],
    ["lauki", "Lauki", "lauki", "लौकी", 1, "pieces", 35, 12, root("#A9CF77", "#82AC50"), "lauki, laukee, bottle gourd, doodhi, dudhi, ghiya, लौकी, घीया, दूधी"],
    ["cucumber", "Cucumber", "cucumber", "खीरा", 500, "g", 30, 20, root("#5BA24A", "#3E7E32"), "cucumber, cucumbers, kheera, khira, kakdi, खीरा, ककड़ी"],
    ["radish", "Radish", "radish", "मूली", 500, "g", 25, 15, root("#F7F4EE", "#D9D2C4"), "radish, mooli, muli, मूली"],
    ["beans", "French beans", "beans", "बीन्स", 250, "g", 30, 20, pods("#6FB350", "#4A8A33"), "beans, french beans, green beans, farasbi, fansi, बीन्स, फलियाँ"],
    ["pumpkin", "Pumpkin", "pumpkin", "कद्दू", 500, "g", 28, 15, round("#E9932E", "#C06F14"), "pumpkin, kaddu, kadoo, sitaphal, कद्दू, सीताफल"],
    ["mint", "Mint", "mint", "पुदीना", 100, "g", 15, 20, leaves("#55B06A", "#398A4C"), "mint, pudina, pudeena, पुदीना"],
    ["curryleaves", "Curry leaves", "curry leaves", "कढ़ी पत्ता", 50, "g", 10, 20, leaves("#3F8140", "#2B602D"), "curry leaves, curry leaf, kadi patta, kadhi patta, curry patta, meetha neem, कढ़ी पत्ता, करी पत्ता, मीठा नीम"],
    ["mushroom", "Mushrooms", "mushrooms", "मशरूम", 200, "g", 50, 6, art("M8 32c0-14 11-22 24-22s24 8 24 22c0 3-4 4-8 4H16c-4 0-8-1-8-4z", "#EFE4D2", "M40 11c10 3 16 11 16 21 0 3-4 4-8 4h-6c4-8 3-18-2-25z", "#D5C4A8", "M25 36h14l2 17c0 3-4 5-9 5s-9-2-9-5z", "#FAF5EA"), "mushroom, mushrooms, khumbi, मशरूम, खुंभी"],
    ["karela", "Karela", "karela", "करेला", 250, "g", 28, 15, pods("#7FAF3E", "#5C8628"), "karela, karele, bitter gourd, करेला, करेले"],
    ["corn", "Sweet corn", "corn", "भुट्टा", 2, "pieces", 40, 12, root("#F3CB3D", "#D3A11A"), "corn, sweet corn, bhutta, makai, makka, भुट्टा, मक्का, स्वीट कॉर्न"],
    // Fruit
    ["apple", "Apples", "apples", "सेब", 4, "pieces", 140, 20, round("#D33A32", "#A92520"), "apple, apples, seb, saib, सेब, एप्पल"],
    ["orange", "Oranges", "oranges", "संतरा", 1, "kg", 90, 15, round("#F08C24", "#CC6A0E"), "orange, oranges, santra, santara, narangi, संतरा, संतरे, नारंगी, ऑरेंज"],
    ["grapes", "Grapes", "grapes", "अंगूर", 500, "g", 80, 12, cluster("#8DBB4E", "#6B9A33", "#5E7D2C"), "grapes, grape, angoor, angur, अंगूर"],
    ["papaya", "Papaya", "papaya", "पपीता", 1, "pieces", 60, 8, root("#F0A03C", "#CC7A1C"), "papaya, papita, papeeta, पपीता"],
    ["pomegranate", "Pomegranates", "pomegranates", "अनार", 2, "pieces", 110, 12, round("#C2324A", "#972036"), "pomegranate, pomegranates, anar, anaar, अनार"],
    ["guava", "Guavas", "guavas", "अमरूद", 500, "g", 55, 12, round("#A8C95A", "#83A63B"), "guava, guavas, amrood, amrud, peru, अमरूद"],
    ["coconut", "Coconut", "coconut", "नारियल", 1, "pieces", 45, 12, round("#8A5A34", "#653F21", "#A97B4E"), "coconut, nariyal, naariyal, नारियल"],
    // Dairy
    ["milksmall", "Milk", "milk", "दूध", 500, "ml", 34, 30, same, ""],
    ["breadsmall", "Bread", "bread", "ब्रेड", 200, "g", 28, 30, same, ""],
    ["butter", "Butter", "butter", "मक्खन", 100, "g", 60, 25, bar("#F7DE7A", "#DDBB45", "#FFF0B0"), "butter, makhan, makkhan, मक्खन, बटर"],
    ["ghee", "Ghee", "ghee", "घी", 500, "ml", 340, 20, jar("#F3C84B", "#D3A021", "#C5392B"), "ghee, desi ghee, घी, देसी घी"],
    ["chaas", "Chaas", "chaas", "छाछ", 500, "ml", 20, 25, bottle("#F4F6FB", "#CFD8EA", "#3C62D9", "#BFD0F5"), "chaas, chhaas, chaach, chhachh, buttermilk, butter milk, mattha, छाछ, मट्ठा"],
    // Flour, grains and quick meals
    ["atta", "Wheat flour", "atta", "आटा", 5, "kg", 260, 20, bag("#D9A860", "#B07F38", "#FFF7E6", "#D9B36F"), "atta, aata, wheat flour, gehu ka atta, gehun ka atta, flour, आटा, गेहूँ का आटा, गेहूं का आटा"],
    ["attasmall", "Wheat flour", "atta", "आटा", 1, "kg", 62, 30, same, ""],
    ["maida", "Maida", "maida", "मैदा", 500, "g", 30, 20, bag("#E6E2DA", "#BFB8AA", "#FFFFFF", "#D8D2C5"), "maida, refined flour, मैदा"],
    ["suji", "Suji", "suji", "सूजी", 500, "g", 32, 20, bag("#EBCF8B", "#C6A351", "#FFFBEF", "#DDBE75"), "suji, sooji, soojee, rava, rawa, semolina, सूजी, रवा"],
    ["besan", "Besan", "besan", "बेसन", 500, "g", 60, 20, bag("#E9B73D", "#C08E18", "#FFF6D8", "#E2B13A"), "besan, gram flour, बेसन"],
    ["sabudana", "Sabudana", "sabudana", "साबूदाना", 500, "g", 65, 20, bag("#B9A7D6", "#8E79B3", "#FFFFFF", "#E9E4F2"), "sabudana, saboodana, sago, tapioca pearls, साबूदाना"],
    ["poha", "Poha", "poha", "पोहा", 500, "g", 40, 20, bag("#7FA8C9", "#557F9F", "#FFFFFF", "#D9D3C2"), "poha, pohe, flattened rice, chivda, पोहा, पोहे, चिवड़ा"],
    ["sevai", "Vermicelli", "vermicelli", "सेवई", 400, "g", 55, 15, bag("#C96F4A", "#9D4C2B", "#FFF3DC", "#E0B56A"), "vermicelli, sevai, seviyan, sewai, semiya, सेवई, सेवइयाँ, सेवइयां"],
    ["pasta", "Pasta", "pasta", "पास्ता", 500, "g", 85, 15, box("#2F6FB5", "#1F4F86", "#5C95D2"), "pasta, macaroni, पास्ता, मैकरोनी"],
    ["noodles", "Noodles", "noodles", "नूडल्स", 280, "g", 60, 25, pouch("#F2C230", "#D0402F", "#FFF6DA"), "noodles, noodle, instant noodles, नूडल्स, नूडल"],
    // Dals and beans
    ["moong", "Moong dal", "moong dal", "मूंग दाल", 1, "kg", 130, 20, bag("#7FB04A", "#5B8A2C", "#FBFFE8", "#E6CE5A"), "moong dal, mung dal, moong daal, moong ki dal, moong, mung, मूंग दाल, मूंग की दाल, मूंग"],
    ["chanadal", "Chana dal", "chana dal", "चना दाल", 1, "kg", 95, 20, bag("#D98A2B", "#AE6512", "#FFF6E0", "#EDB53C"), "chana dal, chana daal, chane ki dal, channa dal, चना दाल, चने की दाल"],
    ["masoor", "Masoor dal", "masoor dal", "मसूर दाल", 1, "kg", 110, 20, bag("#D9694A", "#AE4427", "#FFF0E8", "#E8825C"), "masoor dal, masur dal, masoor daal, masoor ki dal, masoor, masur, red lentils, मसूर दाल, मसूर की दाल, मसूर"],
    ["urad", "Urad dal", "urad dal", "उड़द दाल", 1, "kg", 140, 20, bag("#5B6472", "#3C434F", "#FFFFFF", "#D8D8D0"), "urad dal, urad daal, udad dal, urad ki dal, urad, उड़द दाल, उड़द की दाल, उड़द"],
    ["rajma", "Rajma", "rajma", "राजमा", 500, "g", 80, 20, bag("#9C3B3B", "#742525", "#FFF1EC", "#8E2F2F"), "rajma, raajma, kidney beans, राजमा"],
    ["chole", "Chickpeas", "chickpeas", "छोले", 500, "g", 70, 20, bag("#C7A263", "#9B7A3E", "#FFF9EA", "#DDBE82"), "chickpeas, chole, chhole, kabuli chana, chana, छोले, काबुली चना, चना"],
    // Spices and basics
    ["salt", "Salt", "salt", "नमक", 1, "kg", 25, 30, pouch("#3C62D9", "#2847AB"), "salt, namak, नमक, सॉल्ट"],
    ["sugar", "Sugar", "sugar", "चीनी", 1, "kg", 46, 30, bag("#E77FA0", "#BE5577", "#FFFFFF", "#E8E4DC"), "sugar, chini, cheeni, shakkar, shakar, चीनी, शक्कर, शुगर"],
    ["jaggery", "Jaggery", "jaggery", "गुड़", 500, "g", 45, 20, bar("#B5732E", "#8A5218", "#CF9148"), "jaggery, gud, gur, gudd, गुड़"],
    ["turmeric", "Turmeric powder", "turmeric", "हल्दी", 100, "g", 30, 25, jar("#EDB01F", "#C48808", "#8A5218"), "turmeric, haldi, haldee, turmeric powder, haldi powder, हल्दी, हल्दी पाउडर"],
    ["redchilli", "Red chilli powder", "red chilli powder", "लाल मिर्च", 100, "g", 45, 25, jar("#C93425", "#992015", "#5A1C14"), "red chilli powder, chilli powder, red chilli, lal mirch, laal mirch, lal mirch powder, mirchi powder, लाल मिर्च, लाल मिर्च पाउडर, मिर्ची पाउडर"],
    ["dhaniapowder", "Coriander powder", "coriander powder", "धनिया पाउडर", 100, "g", 35, 25, jar("#A98A45", "#7F652B", "#4E6B2A"), "coriander powder, dhaniya powder, dhania powder, sukha dhaniya, धनिया पाउडर, सूखा धनिया"],
    ["cumin", "Cumin", "cumin", "जीरा", 100, "g", 50, 25, jar("#9A6B3B", "#734B23", "#C5392B"), "cumin, jeera, jira, zeera, cumin seeds, जीरा, ज़ीरा"],
    ["mustardseeds", "Mustard seeds", "mustard seeds", "राई", 100, "g", 20, 25, jar("#4A3226", "#2E1D15", "#E8A628"), "mustard seeds, rai, raai, sarson, राई, सरसों"],
    ["garammasala", "Garam masala", "garam masala", "गरम मसाला", 100, "g", 80, 20, box("#8E3B2A", "#662416", "#B4583F"), "garam masala, masala, गरम मसाला, मसाला"],
    ["pepper", "Black pepper", "black pepper", "काली मिर्च", 50, "g", 70, 20, jar("#3A3A3F", "#1F1F23", "#9AA0AE"), "black pepper, kali mirch, kaali mirch, काली मिर्च"],
    ["cardamom", "Cardamom", "cardamom", "इलायची", 25, "g", 110, 15, nuts("#8DB65C", "#688E3B"), "cardamom, elaichi, ilaichi, elaychi, इलायची"],
    ["cloves", "Cloves", "cloves", "लौंग", 25, "g", 60, 15, jar("#6A3F2A", "#472616", "#C7A263"), "cloves, clove, laung, long mirch, लौंग"],
    ["cinnamon", "Cinnamon", "cinnamon", "दालचीनी", 50, "g", 50, 15, jar("#A5602F", "#7B421A", "#5B8A2C"), "cinnamon, dalchini, daalchini, dal chini, दालचीनी"],
    ["ajwain", "Ajwain", "ajwain", "अजवाइन", 100, "g", 35, 15, jar("#8C7A4B", "#65562F", "#2F8FC4"), "ajwain, ajwayan, carom seeds, अजवाइन, अजवायन"],
    ["mustardoil", "Mustard oil", "mustard oil", "सरसों का तेल", 1, "L", 170, 20, bottle("#D99A1C", "#AB7208", "#2B7A3A", "#FFFFFF"), "mustard oil, sarson ka tel, sarso ka tel, sarson tel, सरसों का तेल, सरसों तेल"],
    // Nuts and dry fruit
    ["almond", "Almonds", "almonds", "बादाम", 250, "g", 260, 15, nuts("#B9773F", "#8D5422"), "almond, almonds, badam, badaam, बादाम"],
    ["raisin", "Raisins", "raisins", "किशमिश", 250, "g", 110, 15, nuts("#9A7A2E", "#6F561A"), "raisins, raisin, kishmish, kismis, किशमिश"],
    ["peanut", "Peanuts", "peanuts", "मूंगफली", 500, "g", 85, 20, nuts("#D9A766", "#B07E3C"), "peanuts, peanut, groundnut, groundnuts, moongfali, mungfali, moongphali, singdana, मूंगफली, सींगदाना"],
    ["dates", "Dates", "dates", "खजूर", 500, "g", 160, 15, nuts("#7A3F22", "#542811"), "dates, khajoor, khajur, खजूर"],
    ["makhana", "Makhana", "makhana", "मखाना", 100, "g", 130, 15, nuts("#F3EBDD", "#D3C5AB"), "makhana, makhane, fox nuts, foxnuts, मखाना, मखाने"],
    // Drinks and snacks
    ["coffee", "Coffee", "coffee", "कॉफ़ी", 100, "g", 190, 20, jar("#5A3422", "#3A1F12", "#C5392B"), "coffee, kofi, kaafi, कॉफ़ी, कॉफी, coffee powder, कॉफ़ी पाउडर, कॉफी पाउडर"],
    ["juice", "Fruit juice", "juice", "जूस", 1, "L", 120, 15, box("#F0922B", "#C96C10", "#F7B465"), "juice, fruit juice, joos, जूस"],
    ["chips", "Potato chips", "chips", "चिप्स", 100, "g", 40, 25, pouch("#E5A21D", "#C5392B"), "chips, potato chips, aloo chips, wafers, चिप्स, वेफर्स"],
    ["namkeen", "Namkeen", "namkeen", "नमकीन", 200, "g", 55, 25, pouch("#D86A2B", "#A94A14"), "namkeen, namkin, bhujia, sev, नमकीन, भुजिया, सेव"],
    ["papad", "Papad", "papad", "पापड़", 200, "g", 70, 20, art(ci(32, 33, 24), "#EED9A6", ci(32, 33, 20), "#F6E7C2", ci(24, 26, 1.8) + ci(38, 24, 1.8) + ci(31, 34, 1.8) + ci(42, 37, 1.8) + ci(24, 42, 1.8) + ci(35, 46, 1.8), "#8A6A35"), "papad, paapad, papadum, पापड़"],
    ["pickle", "Pickle", "pickle", "अचार", 400, "g", 110, 20, jar("#A8791F", "#7C560D", "#C5392B", "#FFF3D0"), "pickle, achar, achaar, aachar, अचार"],
    ["ketchup", "Tomato ketchup", "ketchup", "केचप", 500, "g", 120, 20, bottle("#CB2F22", "#9C1C12", "#FFFFFF", "#FFFFFF"), "ketchup, tomato ketchup, tomato sauce, sauce, केचप, सॉस, टोमेटो सॉस"],
    ["jam", "Mixed fruit jam", "jam", "जैम", 500, "g", 150, 15, jar("#B52A48", "#861832", "#F2C230"), "jam, fruit jam, जैम"],
    ["honey", "Honey", "honey", "शहद", 250, "g", 130, 15, jar("#EBA421", "#C27E08", "#3A3A3F"), "honey, shahad, shehad, madh, शहद, मधु"],
    ["chocolate", "Chocolate", "chocolate", "चॉकलेट", 50, "g", 45, 25, bar("#5B3221", "#3C1D11", "#7D4A33"), "chocolate, chocolates, choklet, चॉकलेट"],
    // For the house
    ["soap", "Bath soap", "soap", "नहाने का साबुन", 4, "pieces", 140, 20, bar("#7FC7B8", "#54A091", "#B5E3DA"), "soap, bath soap, sabun, saabun, nahane ka sabun, साबुन, नहाने का साबुन, सोप"],
    ["detergent", "Washing powder", "washing powder", "कपड़े का पाउडर", 1, "kg", 130, 20, pouch("#2F8FC4", "#1F6C98"), "detergent, washing powder, kapde ka powder, kapde dhone ka powder, surf, डिटर्जेंट, कपड़े का पाउडर, कपड़े धोने का पाउडर, वॉशिंग पाउडर"],
    ["toothpaste", "Toothpaste", "toothpaste", "टूथपेस्ट", 150, "g", 95, 20, tube("#D8362B", "#A9231A", "#FFFFFF"), "toothpaste, tooth paste, टूथपेस्ट, टूथ पेस्ट"],
    ["shampoo", "Shampoo", "shampoo", "शैम्पू", 180, "ml", 140, 15, bottle("#7A5BB5", "#573C8C", "#2E1F52", "#FFFFFF"), "shampoo, shampu, शैम्पू, शैंपू"],
    ["phenyl", "Floor cleaner", "floor cleaner", "फिनाइल", 1, "L", 110, 15, bottle("#3FB0A2", "#24857A", "#1D3FB8", "#FFFFFF"), "floor cleaner, phenyl, finail, phenyle, pocha liquid, फिनाइल, फ़िनाइल"],
    ["matches", "Matches", "matches", "माचिस", 10, "pieces", 20, 25, box("#C5392B", "#8F2218", "#E0B56A"), "matches, matchbox, match box, machis, maachis, माचिस"],
    // Eggs and non-veg come last, with the mark, so nobody has to walk past them.
    ["egg", "Eggs", "eggs", "अंडे", 6, "pieces", 54, 25, eggs, "egg, eggs, anda, ande, anday, andey, andaa, अंडा, अंडे, अण्डा, अण्डे, एग, एग्स"],
    ["chicken", "Chicken", "chicken", "चिकन", 500, "g", 160, 15, leg, "chicken, chiken, murga, murgi, murg, चिकन, मुर्गा, मुर्गी, मुर्ग"],
    ["mutton", "Mutton", "mutton", "मटन", 500, "g", 420, 10, chop, "mutton, gosht, bakra, मटन, गोश्त"],
    ["fish", "Fish", "fish", "मछली", 500, "g", 190, 10, fish, "fish, machli, machhli, machali, macchi, machhi, मछली, फिश"],
    ["prawns", "Prawns", "prawns", "झींगा", 250, "g", 220, 10, prawn, "prawn, prawns, shrimp, jhinga, jheenga, झींगा, प्रॉन"],
  ];
}
/** Products that also come in a smaller pack. People say "bread" or "chhota packet", and code picks which one. */
export const SMALLER: Record<string, string> = { milk: "milksmall", bread: "breadsmall", atta: "attasmall" };
/** Eggs, meat and fish. They carry the mark, and are never suggested for a dish that doesn't name them. */
export const NON_VEG = new Set(["egg", "chicken", "mutton", "fish", "prawns"]);
/** Things that sound like something on the shelf but aren't. "Coconut oil" is neither coconut nor oil. */
export const NOT_THESE = "eggless, egg noodles, chicken masala, egg masala, fish oil, chicken nuggets, coconut oil, nariyal ka tel, nariyal tel, नारियल का तेल, नारियल तेल, olive oil, til ka tel, peanut oil, groundnut oil, coconut milk, coconut water, nariyal pani, नारियल पानी, almond milk, soya milk, soy milk, milk powder, doodh powder, दूध पाउडर, peanut butter, corn flour, cornflour, rice flour, chawal ka atta, brown rice, brown bread, potato starch, tea bags, green tea, tomato puree, baby food, shampoo bar, hand wash, haath dhone ka sabun, mix dal, mixed dal, मिक्स दाल, kala chana, काला चना, pepper powder, paneer masala, chole masala, chaat masala, chai masala, चाय मसाला, dahi vada, butter paper, garlic bread, ginger garlic paste, orange juice, apple juice".split(", ");
