-- بيانات خيالية للتجربة على جهازك فقط
INSERT INTO packages (slug,title_ar,title_en,destination_ar,destination_en,days,nights,price,summary_ar,summary_en,images) VALUES
 ('istanbul-5','إسطنبول 5 أيام','Istanbul, 5 days','إسطنبول','Istanbul',5,4,199,'فندق وجولات واستقبال من المطار.','Hotel, tours and airport pick-up.','["/assets/img/destinations/istanbul.webp"]'),
 ('bali-7','بالي 7 أيام','Bali, 7 days','بالي','Bali',7,6,349,'منتجع على البحر وجولات يومية.','Beach resort and daily tours.','["/assets/img/destinations/bali.webp"]'),
 ('paris-6','باريس 6 أيام','Paris, 6 days','باريس','Paris',6,5,429,'فندق في وسط المدينة.','City-centre hotel.','["/assets/img/destinations/paris.webp"]');
INSERT INTO flights (to_ar,to_en,airline,price) VALUES ('إسطنبول','Istanbul','Demo Air',89),('دبي','Dubai','Demo Air',35);
INSERT INTO visas (country_ar,country_en,type_ar,type_en,processing_ar,processing_en,price) VALUES ('تركيا','Turkey','سياحية','Tourist','3 أيام','3 days',25);
