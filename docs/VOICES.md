# Test with real voices and real phones

Every recording tested so far is a computer voice. This test needs people. It takes about 20 minutes.

## Part 1: 30 recordings
1. Ask 3 or more people. At least one should cook at home. Tell them the recording goes to Sarvam, an AI service, and ask if that is fine.
2. Record on a phone, in a kitchen if you can, with the usual noise. Voice Memos on an iPhone is fine.
3. Each line below is one recording. **Say it your own way, but keep the same items and amounts.**
4. Name each file by its line number: `01.m4a`, `02.m4a` and so on. `.m4a`, `.mp4`, `.mp3`, `.wav` and `.webm` all work.
5. Put them in a folder called `voices` in this project. Git ignores that folder, so nobody's voice is published.
6. Run `node scripts/score-voices.mjs`. It takes about a minute and costs about ₹1.50.

**Pass:** 27 of 30 give the right cart, and no miss gives a wrong cart. A miss must ask again or change nothing.

### Rashi, lines 1 to 15

1. दाल ख़त्म। पनीर भी, छह लोग हैं।
2. यार मुझे दही चाहिए, और पनीर चाहिए, और आलू चाहिए
3. आलू और प्याज़ ख़त्म हो गए हैं
4. दीदी, चीनी नहीं है, चाय पत्ती भी नहीं है
5. आटा ख़त्म हो गया
6. हरी मिर्च, अदरक और लहसुन मँगवा दो
7. दो लीटर दूध चाहिए
8. मूंग दाल और चना दाल दोनों ख़त्म हैं
9. नमक और हल्दी ले आना
10. भैया ने हाँ बोला है, दो किलो काजू
11. भिंडी, गोभी और टमाटर
12. सरसों का तेल ख़त्म हो रहा है
13. बर्तन धोने वाला साबुन चाहिए
14. अंडे ख़त्म हो गए *(nothing should be bought)*
15. अच्छा, ठीक है दीदी *(nothing should be bought)*

### Kokilaben, lines 16 to 25
Her cart starts with dal 1 kg and paneer 600 g.

16. Paneer hata do, dahi daal do
17. Dal do kilo kar do
18. Milk add kar do, aur paneer remove kar do
19. Paneer chaar logon ke liye
20. Ek kilo chini aur ek bread daal do
21. Butter bhi, aur do packet biscuit
22. Dal nahi chahiye
23. Seb aur kele daal do
24. Paneer rehne do, mushroom daal do
25. Haan theek hai *(nothing should be bought)*

### English, lines 26 to 30

26. Please add one litre of milk and some bread
27. Remove the paneer and add curd
28. Make the dal two kilos
29. We need onions, tomatoes and a kilo of sugar
30. Add a dozen eggs please *(nothing should be bought)*

## Part 2: two real phones
Use an iPhone and an Android phone, with the sound on. Note the phone and the step if anything is silent or stuck.
1. **iPhone:** open the live link. Tap Menu, then "Add Rashi's phone", and send the link to the Android phone.
2. **Android:** open it, tap the big mic, allow it, and say line 2. It should show pictures and **say the list aloud**, then say it was sent.
3. **iPhone:** the list appears within 5 seconds. Tap the mic, say "Paneer hata do", then tap Order.
4. **Android:** it turns green and says it is coming. About 15 seconds later both phones say it was delivered.
5. **iPhone:** Menu, "Past orders". The order is there, and "Order again" fills the cart.
6. Lock both phones for a minute, unlock them, and send another list. It should still arrive.
7. Swap: Menu, "Open on another phone" on the iPhone, open that on the Android, and Rashi's link on the iPhone. Do steps 2 to 4 again.
