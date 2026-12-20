"use strict";
/* ============ i18n (all 18 languages complete; allergen names via ALLERGEN_I18N) ============ */
var I18N = {
  en: { backToSignin:"Back to sign in", confirmPwLbl:"Confirm new password", errInvalidEmail:"That email address does not look right.", errOrigin:"This request was blocked. Open scanthisitem.com directly and try again.", errRateLimited:"Too many tries — wait a few minutes and try again.", errServer:"Something went wrong on our side — please try again shortly.", forgotPw:"Forgot password?", newPwLbl:"New password", pwHint:"Passwords must be at least 8 characters.", resetGo:"Set new password", resetInvalid:"This reset link is invalid or has expired. Request a new one from the sign-in page.", resetManual:"Email sending is not set up yet, so no link was sent. Write to scanthisitem@gmail.com and we will reset your password by hand.", resetMismatch:"The two passwords do not match.", resetPrompt:"Enter the email for your account and we will send you a link to reset your password.", resetSend:"Email me a reset link", resetSent:"If that email has an account, a reset link is on its way. If no email arrives within a few minutes, check spam or write to scanthisitem@gmail.com for a manual reset.", resetSuccess:"Your password has been changed. Sign in with your new password.", resetTitle:"Reset your password", title:"Scan This Item", moreWays:"More ways to check", subsBtn:"Subscription", headline:"Food Label Scanner", subtitle:"Scan This Item scans the barcode and answers in plain words.", language:"Language",
    histTitle:"Scan history", histNote:"Saved on this device only. Tap ★ to keep a favorite — tap an item to check it again.", histEmpty:"No scans yet. Scan a barcode and it will show up here.", histClear:"Clear history (keeps ★ favorites)",
    foodTitle:"Food Analyzer", foodDesc:"What is really in this food label?",
    dairyNote:"Checking for dairy or allergens in your own food?",
    foodPh:"Paste the ingredient list from any food label…",
    sampleCandy:"Try: Candy", sampleSoda:"Try: Soda", sampleYogurt:"Try: Plain Yogurt", analyze:"Analyze",
    clean:"CLEAN", some:"SOME FLAGS", many:"MANY FLAGS",
    flagsTitle:"Flagged ingredients", allergensTitle:"Declared on the label", sugarsLine:"Added-sugar names found",
    noFlags:"Nothing on our flag list was found in this label.", noAllergens:"No allergens are declared in this product's label data.",
    allergensIncomplete:"Not provided in this database record",
    foodFooter:"Starter list for testing — not medical advice.",
    regionLbl:"Select your region", regionUS:"United States", regionCA:"Canada", regionAU:"Australia", regionUK:"United Kingdom", regionFR:"France", regionDE:"Germany", regionES:"Spain", regionWorld:"World (everywhere else)",
    scanBtn:"SCAN BARCODE",
    recallsBtn:"Recalls", recallsDesc:"Food recall alerts.", 
    stillBtn:"Still Good?", stillDesc:"Past its date — how long does it keep?", 
    allergiesBtn:"Allergies",
    scanNote:"Scan a barcode, type a product name, or paste ingredients. Scanned barcodes are looked up live in the free Open Food Facts database.",
    scanTitle:"Scan a barcode", scanClose:"Close",
    barcodePh:"Type the barcode numbers…", barcodeGo:"Look up",
    camOff:"Camera scanning not available here — type the barcode numbers instead.",
    lookingUp:"Looking up…", offName:"Scanned product",
    offNoIng:"No ingredient list in the database for this one yet — paste the ingredients from the label instead.",
    offNotFound:"That barcode isn't in the database yet — we're still adding food and cosmetics. Paste the ingredients from the label to get a score, or try the product name.", nfPaste:"Paste the ingredients", nfName:"Search by product name", srcLabel:"Source:",
    offUnreachable:"Couldn't reach the Open Food Facts database just now — check your connection and try again.",
    offNotFoundStore:"That looks like a store-printed barcode (fresh counter / deli items) — those aren't in any product database. Check the printed label, or paste the ingredients from it instead.",
    basisNote:"Based on this product's label data — ingredients and declared allergens.", sourceLbl:"Source",
    nutriScore:"Nutrition score", nutriScoreComputed:"Nutrition score (Nutri-Score method)", catAdd:"Additives & Chemicals", catSugar:"Added Sugars", catFat:"Fats & Processing",
    iron:"Iron", ironPerServing:"per serving", ironPer100g:"per 100 g", calories:"Calories", caloriesPerServing:"per serving", caloriesPer100g:"per 100 g", caloriesDayShare:"≈ {p}% of a 2,000-calorie day", caloriesWholePackage:"Whole package", caloriesServings:"{n} servings", ironDV:"{p}% of the daily value", ironNone:"Iron: not listed for this product",
    lvlLow:"LOW", lvlMed:"MEDIUM", lvlHigh:"HIGH", saferEnd:"Fewer flags", riskEnd:"More flags",
    styleLbl:"Style", whoLbl:"Who's eating?", nobody:"Nobody", familyBtn:"Family",
    familyTitle:"Family", familyDesc:"Up to 3 people, saved on this device only. Pick the allergens each person must avoid, then tap their name at the top before checking a food.",
    personLbl:"Person", namePh:"Name (e.g. Dad)", watchLbl:"Watch these allergens:",
    listenBtn:"Listen", shareBtn:"Share", copied:"Copied!", swapTitle:"Better choice",
    forTxt:"For {n}: contains {a}.",
    highSugar:"High sugar", highAdd:"High additives", highFat:"High fat", flaggedN:"{n} ingredients flagged.",
    swapSoda:"Sparkling water or plain water — the same fizz, without the sugar.",
    swapCandy:"Fresh fruit — an apple, a banana or a handful of berries.",
    swapChips:"Plain air-popped popcorn with a pinch of salt.",
    swapChoc:"Fresh berries or apple slices with a pinch of cinnamon.",
    swapSugarGeneric:"Look for the same food with no added sugar — check the label for sugar, syrups and juices.",
    swapAddGeneric:"Look for a version with a short ingredient list you recognize.",
    swapFatGeneric:"Look for a version without partially hydrogenated oils or palm oil.",
    pastedLbl:"Food label", tabHome:"Home", tabFood:"Food", tabAllergy:"Allergy",
    prodPh:"Type a product name…", prodGo:"Check",
    prodNote:"Name search checks the built-in starter products. Barcode scans search the whole Open Food Facts database.",
    prodMiss:"Not in the test set yet — paste its ingredients below instead.",
    lookupPh:"Look up an ingredient…", lookupBtn:"Look up",
    ingListTitle:"Ingredients in this label — tap one",
    flaggedWord:"Flagged", okWord:"Not flagged", allergenWord:"Major allergen", unknownWord:"Not in the starter dictionary",
    allergenWhat:"One of the 9 major food allergens.", allergenReason:"People with a {a} allergy must avoid it — it has to be declared on food labels.",
    okReason:"Nothing on our flag list matches this ingredient.",
    unknownWhat:"Not in our starter dictionary yet.", unknownReason:"We don't have a card for this one yet. No recorded concern is not a guarantee — check the official label if unsure.",
    acctTitle:"Account", acctFreeNote:"Free plan — 3 free scans. Create a free account to start a 7-day Premium trial.",
    createAcct:"Create free account", signInBtn:"Sign in", signOutBtn:"Sign out", upgradeBtn:"Upgrade",
    authCreateTitle:"Create your free account", authSigninTitle:"Sign in",
    authDesc:"A free account starts a 7-day Premium trial. Your password is stored only as a scrambled hash — never in plain text.", acctFirstNote:"Create your free account first — your plan attaches to it the moment you pay.", supportLine:"Questions or a problem with your subscription? Email us: scanthisitem@gmail.com",
    emailPh:"Email address", passPh:"Password (8+ characters)", authGoCreate:"Create account", authGoSignin:"Sign in",
    authToSignin:"Already have an account? Sign in", authToCreate:"New here? Create a free account",
    planFree:"FREE", planTrial:"TRIAL", planStandard:"STANDARD", planPremium:"PREMIUM",
    trialLeft:"{d} day(s) of Premium trial left", planUntil:"Plan active until {d}",
    premiumTitle:"Scan This Item Plans",
    premiumDesc:"The free plan gives you 3 free scans. The paid plans remove the limit and add the big history, unlimited favorites and name search across the whole library — and the Premium plan adds cosmetics scanning.", payOk:"Payment confirmed — your plan is now active. Thank you!", payFail:"We couldn't confirm that payment yet. If you paid, it will link when you sign in — or contact us and we'll sort it out.", catBeauty:"Cosmetics", catBeer:"Beer / Wine", cosmeticsTitle:"Cosmetics", beautyScore:"Beauty score", beautyNoScore:"No Score", beautyDisclaimer:"This is ingredient information, not medical advice.", cosmeticsIng:"Ingredients (INCI)", cosmeticsLocked:"Cosmetics scanning comes with the Premium plan ($20/yr).", cosmeticsNotFound:"That barcode isn't in the free Open Beauty Facts database yet.", cosmeticsCoverage:"Cosmetics lookup covers a limited set of products, drawn from the Open Beauty Facts database and records we verify from the physical label. We add new ones steadily — many products aren't listed yet.", premiumCosmeticsNote:"Premium adds cosmetics lookup for a limited set of products. We verify every cosmetics record from the physical label and add new ones steadily — many products aren't listed yet. Food coverage is the full database.", refTitle:"Refer & Earn", refCount:"{x} of 10 — {n} more friends and your free year unlocks", refOne:"{x} of 10 — 1 more friend and your free year unlocks", refDone:"You did it — your free year is unlocked!", refUntil:"Unlimited scans until {d}", refYourLink:"Your link", refCopyLink:"Copy link", refShareInvite:"Share your link", refQrNote:"Or let a friend scan your code", refInviteText:"I'm using Scan This Item — scan any grocery barcode and see what's in your food. Try it free with my link: {link}", refShareScore:"Share this score", refScoreText:"I scanned {name} — {score}/100 on Scan This Item {link}",
    testBanner:"🧪 TEST MODE — checkout is a placeholder while payments are being connected. No real payment is taken.", limitHit:"You've used your 3 free scans — go unlimited with one of the plans below.", promoTitle:"Have a code?", promoPh:"Enter your code", promoBtn:"Redeem code", promoOk:"Code applied — unlimited scans until {d}. Happy scanning!", promoBad:"That code doesn't work — check the spelling and try again.", promoActive:"Your code is active — unlimited scans until {d}.", promoUsed:"That code has already been used — each gift code works only once.", followUs:"Follow us", updatesLink:"Updates",
    stdF1:"Name search across the whole library", stdF2:"History up to 300 scans", stdF3:"Unlimited ★ favorites", stdF4:"Needs internet",
    offF1:"Everything in Standard", offF2:"Cosmetics scanning — beauty & personal care", offF3:"Full ingredient lists for cosmetics", offF4:"From the Open Beauty Facts database", offF5:"Find My Beer & Wine — the beer & wine finder",
    getStandard:"Get Standard", getStandard6:"Get Standard — $6/6 months", getStandard12:"Get Standard — $10/yr", getPremium:"Get Premium — $20/yr", upgradePremium:"Upgrade to Premium — $20/yr", currentPlanBtn:"Current plan",
    rcptTitle:"Receipt scanner — add-on", rcptBtn:"Coming soon",
    rcptScanTitle:"Scan my receipt", rcptBadge:"NEW — IN TESTING", rcptScanDesc:"Take a photo of your grocery receipt and Scan This Item looks up every item on it at once, showing each item's label data — ingredients and what the label declares. The photo is read right on your phone; it is never uploaded or stored.", rcptScanBtn:"Scan my receipt", rcptCamBtn:"Take a photo", rcptGalBtn:"Choose from my photos", rcptReading:"Reading your receipt…", rcptChecking:"Checking {n} items…", rcptNoItems:"Couldn't read any items from that photo. Try a flatter photo with good light and the receipt filling the frame. Your free demo scan was not used.", rcptSummary:"Checked {n} items · {k} need a look", rcptNotMatched:"{u} couldn't be matched", rcptUnmatched:"Couldn't match — check this one yourself", rcptRollup:"For {n} — {a}: {list}", rcptMatchedAs:"Matched: {n}", rcptHistName:"Receipt — {n} items", rcptDemoNote:"You have 1 free demo receipt scan — tap the button and pick a receipt photo.", rcptDemoUsed:"Your free demo receipt scan is used.", rcptGateAddon:"Receipt scans are the +$5/yr add-on for Standard and Premium members. It opens with the full receipt release — not buyable yet.", rcptErr:"Something went wrong reading that photo. Please try again.",
    checkoutStd:"Standard — $6 for 6 months or $10 for a year (test mode)", checkoutPrm:"Premium — $20 for 12 months (test mode)",
    checkoutUpg:"Upgrade to Premium — $20 for 12 months (test mode). In test mode the switch is instant and starts a fresh year.",
    payTestBtn:"Pay — TEST MODE", ccNote:"Test checkout only — this card is Stripe's public test card. Nothing is charged.",
    packTitle:"Offline pack", packDesc:"The whole Scan This Item library, saved on this device. Once it's downloaded, barcode checks work with no internet at all.",
    packBtn:"Download offline pack", packHave:"Offline pack on this device: {n} products · updated {d}", packNone:"No offline pack on this device yet.",
    packLocked:"The offline pack comes with the Premium plan ($20/yr).", packFail:"Download failed — check your connection and try again.",
    histCapFree:"Free plan keeps your last 25 scans and 5 ★ favorites.", histCapPremium:"Premium: history up to 300 scans, unlimited ★ favorites.",
    favCap:"Free plan keeps 5 ★ favorites — Premium makes them unlimited.",
    prodMissPremium:"Name search across the whole library is a Premium feature — barcode scanning stays free. Create a free account to try Premium for 7 days.",
    libSearching:"Searching the library…", libNone:"Nothing in the library matches that name yet — try the barcode instead.",
    offOfflineMiss:"You're offline, so this barcode can't be checked right now. It will check live when you're back online.",
    howLink:"How we check", whatsLink:"What's in your food?" },
  es: { backToSignin:"Volver a iniciar sesión", confirmPwLbl:"Confirmar la contraseña nueva", errInvalidEmail:"Esa dirección de correo no parece válida.", errOrigin:"Esta solicitud fue bloqueada. Abre scanthisitem.com directamente e inténtalo de nuevo.", errRateLimited:"Demasiados intentos — espera unos minutos e inténtalo de nuevo.", errServer:"Algo salió mal de nuestro lado — inténtalo de nuevo en un momento.", forgotPw:"¿Olvidaste tu contraseña?", newPwLbl:"Contraseña nueva", pwHint:"Las contraseñas deben tener al menos 8 caracteres.", resetGo:"Guardar la contraseña nueva", resetInvalid:"Este enlace de restablecimiento no es válido o ha caducado. Solicita uno nuevo desde la página de inicio de sesión.", resetManual:"El envío de correos aún no está configurado, así que no se envió ningún enlace. Escribe a scanthisitem@gmail.com y restableceremos tu contraseña a mano.", resetMismatch:"Las dos contraseñas no coinciden.", resetPrompt:"Escribe el correo de tu cuenta y te enviaremos un enlace para restablecer tu contraseña.", resetSend:"Enviarme el enlace por correo", resetSent:"Si ese correo tiene una cuenta, un enlace de restablecimiento va en camino. Si no llega ningún correo en unos minutos, revisa el spam o escribe a scanthisitem@gmail.com para un restablecimiento manual.", resetSuccess:"Tu contraseña ha cambiado. Inicia sesión con tu contraseña nueva.", resetTitle:"Restablecer tu contraseña", sourceLbl:"Fuente", howLink:"Cómo verificamos", whatsLink:"¿Qué hay en tu comida?", title:"Scan This Item", moreWays:"Más formas de consultar", subsBtn:"Suscripción", headline:"Food Label Scanner", subtitle:"Scan This Item escanea el código de barras y responde en palabras simples.", language:"Idioma",
    histTitle:"Historial de escaneos", histNote:"Guardado solo en este dispositivo. Toca ★ para guardar un favorito; toca un producto para revisarlo otra vez.", histEmpty:"Aún no hay escaneos. Escanea un código de barras y aparecerá aquí.", histClear:"Borrar historial (conserva los ★ favoritos)",
    foodTitle:"Analizador de Alimentos", foodDesc:"¿Qué hay realmente en esta etiqueta?",
    dairyNote:"¿Buscas lácteos o alérgenos en tu propia comida?",
    foodPh:"Pega la lista de ingredientes de cualquier etiqueta…",
    sampleCandy:"Probar: Dulce", sampleSoda:"Probar: Refresco", sampleYogurt:"Probar: Yogur natural", analyze:"Analizar",
    clean:"LIMPIO", some:"ALGUNAS ALERTAS", many:"MUCHAS ALERTAS",
    flagsTitle:"Ingredientes marcados", allergensTitle:"Alérgenos encontrados", sugarsLine:"Nombres de azúcar añadido encontrados",
    noFlags:"No se encontró nada de nuestra lista de alertas en esta etiqueta.", noAllergens:"No se encontró ninguno de los 9 alérgenos principales en los datos de la etiqueta.",
    allergensIncomplete:"No consta en este registro de la base de datos",
    foodFooter:"Lista inicial para pruebas — no es consejo médico.",
    regionLbl:"Elige tu región", regionUS:"Estados Unidos", regionCA:"Canadá", regionAU:"Australia", regionUK:"Reino Unido", regionFR:"Francia", regionDE:"Alemania", regionES:"España", regionWorld:"Mundo (todos los demás)",
    scanBtn:"ESCANEAR CÓDIGO",
    recallsBtn:"Retiradas", recallsDesc:"Alertas de retirada de alimentos.", 
    stillBtn:"¿Aún sirve?", stillDesc:"Pasado de fecha — ¿cuánto tiempo dura?", 
    allergiesBtn:"Alergias",
    scanNote:"Escanea un código de barras, escribe el nombre de un producto o pega los ingredientes. Los códigos escaneados se buscan en vivo en la base de datos gratuita Open Food Facts.",
    scanTitle:"Escanea un código de barras", scanClose:"Cerrar",
    barcodePh:"Escribe los números del código…", barcodeGo:"Buscar",
    camOff:"El escaneo con cámara no está disponible aquí — escribe los números del código.",
    lookingUp:"Buscando…", offName:"Producto escaneado",
    offNoIng:"Aún no hay lista de ingredientes en la base de datos para este producto — pega los ingredientes de la etiqueta.",
    offNotFound:"Ese código aún no está en la base de datos — seguimos agregando alimentos y cosméticos. Pega los ingredientes de la etiqueta para obtener una puntuación, o prueba con el nombre del producto.", nfPaste:"Pegar los ingredientes", nfName:"Buscar por nombre del producto", srcLabel:"Fuente:",
    offNotFoundStore:"Ese parece un código impreso por la tienda (productos frescos / delicatessen) — esos no están en ninguna base de datos. Revisa la etiqueta impresa o pega los ingredientes de la etiqueta.",
    basisNote:"Según los datos de la etiqueta de este producto: ingredientes y alérgenos declarados.",
    nutriScore:"Puntuación nutricional", nutriScoreComputed:"Puntuación nutricional (método Nutri-Score)", catAdd:"Aditivos y químicos", catSugar:"Azúcares añadidos", catFat:"Grasas y procesamiento",
    iron:"Hierro", ironPerServing:"por porción", ironPer100g:"por 100 g", calories:"Calorías", caloriesPerServing:"por porción", caloriesPer100g:"por 100 g", caloriesDayShare:"≈ {p}% de un día de 2.000 calorías", caloriesWholePackage:"Paquete entero", caloriesServings:"{n} porciones", ironDV:"{p}% del valor diario", ironNone:"Hierro: no figura en este producto",
    lvlLow:"BAJO", lvlMed:"MEDIO", lvlHigh:"ALTO", saferEnd:"Menos alertas", riskEnd:"Más alertas",
    styleLbl:"Estilo", whoLbl:"¿Quién va a comer?", nobody:"Nadie", familyBtn:"Familia",
    familyTitle:"Familia", familyDesc:"Hasta 3 personas, guardado solo en este dispositivo. Elige los alérgenos que cada persona debe evitar y toca su nombre arriba antes de revisar un alimento.",
    personLbl:"Persona", namePh:"Nombre (ej. Papá)", watchLbl:"Vigilar estos alérgenos:",
    listenBtn:"Escuchar", shareBtn:"Compartir", copied:"¡Copiado!", swapTitle:"Mejor opción",
    forTxt:"Para {n}: contiene {a}.",
    highSugar:"Mucha azúcar", highAdd:"Muchos aditivos", highFat:"Mucha grasa", flaggedN:"{n} ingredientes marcados.",
    swapSoda:"Agua con gas o agua natural — el mismo gas, sin el azúcar.",
    swapCandy:"Fruta fresca — una manzana, un plátano o un puñado de bayas.",
    swapChips:"Palomitas naturales hechas en casa con una pizca de sal.",
    swapChoc:"Bayas frescas o rodajas de manzana con una pizca de canela.",
    swapSugarGeneric:"Busca el mismo alimento sin azúcar añadido — revisa la etiqueta en busca de azúcar, jarabes y jugos.",
    swapAddGeneric:"Busca una versión con una lista corta de ingredientes que reconozcas.",
    swapFatGeneric:"Busca una versión sin aceites parcialmente hidrogenados ni aceite de palma.",
    pastedLbl:"Etiqueta de comida", tabHome:"Inicio", tabFood:"Comida", tabAllergy:"Alergia",
    prodPh:"Escribe el nombre de un producto…", prodGo:"Revisar",
    prodNote:"La búsqueda por nombre revisa los productos iniciales incluidos. Los códigos de barras se buscan en toda la base de datos Open Food Facts.",
    prodMiss:"Aún no está en el set de prueba — mejor pega sus ingredientes abajo.",
    lookupPh:"Busca un ingrediente…", lookupBtn:"Buscar",
    ingListTitle:"Ingredientes de esta etiqueta — toca uno",
    flaggedWord:"Marcado", okWord:"Sin alertas", allergenWord:"Alérgeno principal", unknownWord:"No está en el diccionario inicial",
    allergenWhat:"Uno de los 9 alérgenos alimentarios principales.", allergenReason:"Las personas con alergia a {a} deben evitarlo — tiene que declararse en las etiquetas.",
    okReason:"Nada de nuestra lista de alertas coincide con este ingrediente.",
    unknownWhat:"Aún no está en nuestro diccionario inicial.", unknownReason:"Todavía no tenemos una tarjeta para este. Que no haya una preocupación registrada no es una garantía — revisa la etiqueta oficial si tienes dudas.",
    acctTitle:"Cuenta", acctFreeNote:"Plan gratuito — 3 escaneos gratis. Crea una cuenta gratis y empieza una prueba Premium de 7 días.",
    createAcct:"Crear cuenta gratis", signInBtn:"Iniciar sesión", signOutBtn:"Cerrar sesión", upgradeBtn:"Mejorar plan",
    authCreateTitle:"Crea tu cuenta gratis", authSigninTitle:"Iniciar sesión",
    authDesc:"Una cuenta gratis empieza una prueba Premium de 7 días. Tu contraseña se guarda solo como un código cifrado, nunca en texto plano.", acctFirstNote:"Crea primero tu cuenta gratuita: tu plan se vincula a ella en el momento en que pagas.", supportLine:"¿Preguntas o un problema con tu suscripción? Escríbenos: scanthisitem@gmail.com",
    emailPh:"Correo electrónico", passPh:"Contraseña (8+ caracteres)", authGoCreate:"Crear cuenta", authGoSignin:"Iniciar sesión",
    authToSignin:"¿Ya tienes cuenta? Inicia sesión", authToCreate:"¿Nuevo aquí? Crea una cuenta gratis",
    planFree:"GRATIS", planTrial:"PRUEBA", planStandard:"STANDARD", planPremium:"PREMIUM",
    trialLeft:"Te quedan {d} día(s) de prueba Premium", planUntil:"Plan activo hasta el {d}",
    premiumTitle:"Planes de Scan This Item",
    premiumDesc:"El plan gratuito te da 3 escaneos gratis. Los planes de pago quitan el límite y añaden el historial grande, favoritos ilimitados y búsqueda por nombre en toda la biblioteca — y el plan Premium añade el escaneo de cosméticos.", payOk:"Pago confirmado — tu plan ya está activo. ¡Gracias!", payFail:"Aún no pudimos confirmar ese pago. Si pagaste, se vinculará cuando inicies sesión — o contáctanos y lo resolvemos.", catBeauty:"Cosméticos", catBeer:"Cerveza / Vino", cosmeticsTitle:"Cosméticos", beautyScore:"Puntuación de belleza", beautyNoScore:"Sin puntuación", beautyDisclaimer:"Esto es información sobre ingredientes, no un consejo médico.", cosmeticsIng:"Ingredientes (INCI)", cosmeticsLocked:"El escaneo de cosméticos viene con el plan Premium ($20/año).", cosmeticsNotFound:"Ese código no está todavía en la base de datos gratuita Open Beauty Facts.", cosmeticsCoverage:"La búsqueda de cosméticos cubre un conjunto limitado de productos, procedentes de la base de datos Open Beauty Facts y de registros que verificamos desde la etiqueta física. Añadimos nuevos de forma constante — muchos productos aún no están incluidos.", premiumCosmeticsNote:"Premium añade la búsqueda de cosméticos para un conjunto limitado de productos. Verificamos cada registro de cosméticos desde la etiqueta física y añadimos nuevos de forma constante — muchos productos aún no están incluidos. La cobertura de alimentos es la base de datos completa.", refTitle:"Recomienda y gana", refCount:"{x} de 10 — {n} amigos más y tu año gratis se desbloquea", refOne:"{x} de 10 — 1 amigo más y tu año gratis se desbloquea", refDone:"¡Lo lograste — tu año gratis está desbloqueado!", refUntil:"Escaneos ilimitados hasta el {d}", refYourLink:"Tu enlace", refCopyLink:"Copiar enlace", refShareInvite:"Comparte tu enlace", refQrNote:"O deja que un amigo escanee tu código", refInviteText:"Estoy usando Scan This Item — escanea cualquier código de barras y mira qué contiene tu comida. Pruébalo gratis con mi enlace: {link}", refShareScore:"Compartir este resultado", refScoreText:"Escaneé {name} — {score}/100 en Scan This Item {link}",
    testBanner:"🧪 MODO DE PRUEBA — el pago es un marcador mientras se conectan los pagos. No se cobra nada real.", limitHit:"Ya usaste tus 3 escaneos gratis — escanea sin límite con uno de los planes de abajo.", promoTitle:"¿Tienes un código?", promoPh:"Escribe tu código", promoBtn:"Canjear código", promoOk:"Código aplicado — escaneos ilimitados hasta el {d}. ¡Feliz escaneo!", promoBad:"Ese código no funciona — revisa la ortografía e inténtalo otra vez.", promoActive:"Tu código está activo — escaneos ilimitados hasta el {d}.", promoUsed:"Ese código ya fue utilizado — cada código de regalo funciona solo una vez.", followUs:"Síguenos", updatesLink:"Novedades",
    stdF1:"Búsqueda por nombre en toda la biblioteca", stdF2:"Historial de hasta 300 escaneos", stdF3:"★ favoritos ilimitados", stdF4:"Necesita internet",
    offF1:"Todo lo de Standard", offF2:"Escaneo de cosméticos — belleza y cuidado personal", offF3:"Listas completas de ingredientes de cosméticos", offF4:"De la base de datos Open Beauty Facts", offF5:"Find My Beer & Wine — el buscador de cervezas y vinos",
    getStandard:"Obtener Standard", getStandard6:"Obtener Standard — $6/6 meses", getStandard12:"Obtener Standard — $10/año", getPremium:"Obtener Premium — $20/año", upgradePremium:"Mejorar a Premium — $20/año", currentPlanBtn:"Plan actual",
    rcptTitle:"Escáner de recibos — extra", rcptBtn:"Muy pronto",
    rcptScanTitle:"Escanear mi recibo", rcptBadge:"NUEVO — EN PRUEBAS", rcptScanDesc:"Haz una foto de tu recibo de compras y Scan This Item busca cada artículo de una vez, mostrando los datos de la etiqueta de cada uno. La foto se lee en tu teléfono; nunca se sube ni se guarda.", rcptScanBtn:"Escanear mi recibo", rcptCamBtn:"Hacer una foto", rcptGalBtn:"Elegir de mis fotos", rcptReading:"Leyendo tu recibo…", rcptChecking:"Revisando {n} artículos…", rcptNoItems:"No se pudo leer ningún artículo de esa foto. Prueba con una foto más plana y con buena luz. Tu escaneo gratis no se usó.", rcptSummary:"{n} artículos revisados · {k} necesitan atención", rcptNotMatched:"{u} sin coincidencia", rcptUnmatched:"Sin coincidencia — revísalo tú mismo", rcptRollup:"Para {n} — {a}: {list}", rcptMatchedAs:"Coincide con: {n}", rcptHistName:"Recibo — {n} artículos", rcptDemoNote:"Tienes 1 escaneo de recibo gratis de prueba — toca el botón y elige una foto del recibo.", rcptDemoUsed:"Tu escaneo de recibo gratis ya se usó.", rcptGateAddon:"Los escaneos de recibos son el extra de +$5/año para miembros Standard y Premium. Llega con el lanzamiento completo de recibos — aún no se puede comprar.", rcptErr:"Algo salió mal al leer esa foto. Inténtalo de nuevo.",
    checkoutStd:"Standard — $6 por 6 meses o $10 por un año (modo de prueba)", checkoutPrm:"Premium — $20 por 12 meses (modo de prueba)",
    checkoutUpg:"Mejora a Premium — $20 por 12 meses (modo de prueba). En modo de prueba el cambio es instantáneo y empieza un año nuevo.",
    payTestBtn:"Pagar — MODO DE PRUEBA", ccNote:"Pago de prueba solamente — esta es la tarjeta pública de prueba de Stripe. No se cobra nada.",
    packTitle:"Paquete sin conexión", packDesc:"Toda la biblioteca de Scan This Item, guardada en este dispositivo. Una vez descargada, las revisiones de códigos funcionan sin internet.",
    packBtn:"Descargar paquete sin conexión", packHave:"Paquete sin conexión en este dispositivo: {n} productos · actualizado el {d}", packNone:"Aún no hay paquete sin conexión en este dispositivo.",
    packLocked:"El paquete sin conexión viene con el plan Premium ($20/año).", packFail:"La descarga falló — revisa tu conexión e inténtalo otra vez.",
    histCapFree:"El plan gratis guarda tus últimos 25 escaneos y 5 ★ favoritos.", histCapPremium:"Premium: historial de hasta 300 escaneos, ★ favoritos ilimitados.",
    favCap:"El plan gratis guarda 5 ★ favoritos — Premium los hace ilimitados.",
    prodMissPremium:"La búsqueda por nombre en toda la biblioteca es una función Premium — escanear códigos sigue siendo gratis. Crea una cuenta gratis y prueba Premium por 7 días.",
    libSearching:"Buscando en la biblioteca…", libNone:"Nada en la biblioteca coincide con ese nombre aún — prueba con el código de barras.",
    offOfflineMiss:"Estás sin conexión y ese código no está en tu paquete sin conexión. Se revisará en vivo cuando vuelvas a conectarte." },
  fr: { backToSignin:"Retour à la connexion", confirmPwLbl:"Confirmer le nouveau mot de passe", errInvalidEmail:"Cette adresse e-mail semble incorrecte.", errOrigin:"Cette demande a été bloquée. Ouvrez directement scanthisitem.com et réessayez.", errRateLimited:"Trop d'essais — attendez quelques minutes et réessayez.", errServer:"Un problème est survenu de notre côté — réessayez dans un instant.", forgotPw:"Mot de passe oublié ?", newPwLbl:"Nouveau mot de passe", pwHint:"Les mots de passe doivent comporter au moins 8 caractères.", resetGo:"Enregistrer le nouveau mot de passe", resetInvalid:"Ce lien de réinitialisation est invalide ou a expiré. Demandez-en un nouveau depuis la page de connexion.", resetManual:"L'envoi d'e-mails n'est pas encore configuré, aucun lien n'a donc été envoyé. Écrivez à scanthisitem@gmail.com et nous réinitialiserons votre mot de passe à la main.", resetMismatch:"Les deux mots de passe ne correspondent pas.", resetPrompt:"Saisissez l'e-mail de votre compte et nous vous enverrons un lien pour réinitialiser votre mot de passe.", resetSend:"M'envoyer un lien par e-mail", resetSent:"Si cet e-mail correspond à un compte, un lien de réinitialisation est en route. Si aucun e-mail n'arrive dans quelques minutes, vérifiez vos spams ou écrivez à scanthisitem@gmail.com pour une réinitialisation manuelle.", resetSuccess:"Votre mot de passe a été modifié. Connectez-vous avec votre nouveau mot de passe.", resetTitle:"Réinitialiser votre mot de passe", basisNote:"Basé sur les données d'étiquette de ce produit — ingrédients et allergènes déclarés.", sourceLbl:"Source", saferEnd:"Moins signalé", riskEnd:"Plus signalé", noAllergens:"Aucun allergène n'est déclaré dans les données d'étiquette de ce produit.", stillDesc:"Date dépassée — combien de temps se conserve-t-il ?", swapCandy:"Des fruits frais — une pomme, une banane ou une poignée de baies.", swapChoc:"Des baies fraîches ou des tranches de pomme avec une pincée de cannelle.", okWord:"Non signalé", okReason:"Aucun élément de notre liste ne correspond à cet ingrédient.", howLink:"Comment nous vérifions", whatsLink:"Qu'y a-t-il dans votre nourriture ?", title:"Scan This Item", moreWays:"Autres façons de vérifier", subsBtn:"Abonnement", headline:"Food Label Scanner", subtitle:"Scan This Item scanne le code-barres et répond en mots simples.", language:"Langue",
    histTitle:"Historique des scans", histNote:"Enregistré sur cet appareil uniquement. Touchez ★ pour garder un favori — touchez un article pour le revérifier.", histEmpty:"Aucun scan pour le moment. Scannez un code-barres et il apparaîtra ici.", histClear:"Effacer l'historique (garde les ★ favoris)",
    foodTitle:"Analyseur d'aliments", foodDesc:"Qu'y a-t-il vraiment dans cette étiquette ?", dairyNote:"Vous cherchez des produits laitiers ou des allergènes dans vos propres aliments ?", foodPh:"Collez la liste des ingrédients d'une étiquette…",
    sampleCandy:"Essayer : Bonbons", sampleSoda:"Essayer : Soda", sampleYogurt:"Essayer : Yaourt nature", analyze:"Analyser",
    clean:"PROPRE", some:"QUELQUES ALERTES", many:"BEAUCOUP D'ALERTES", flagsTitle:"Ingrédients signalés",
    allergensTitle:"Allergènes trouvés", sugarsLine:"Noms de sucres ajoutés trouvés", noFlags:"Rien de notre liste d'alertes n'a été trouvé dans cette étiquette.", allergensIncomplete:"Non fourni dans cet enregistrement de la base de données", foodFooter:"Liste de départ pour les tests — pas un avis médical.", regionLbl:"Choisissez votre région", regionUS:"États-Unis",
    regionCA:"Canada", regionAU:"Australie", regionUK:"Royaume-Uni", regionFR:"France",
    regionDE:"Allemagne", regionES:"Espagne", regionWorld:"Monde (partout ailleurs)", scanBtn:"SCANNER LE CODE-BARRES",
    recallsBtn:"Rappels", recallsDesc:"Alertes de rappel d'aliments.", stillBtn:"Encore bon ?",
    allergiesBtn:"Allergies", scanNote:"Scannez un code-barres, tapez le nom d'un produit ou collez les ingrédients. Les codes-barres scannés sont recherchés en direct dans la base gratuite Open Food Facts.",
    scanTitle:"Scanner un code-barres", scanClose:"Fermer", barcodePh:"Tapez les chiffres du code-barres…", barcodeGo:"Rechercher",
    camOff:"Le scan par caméra n'est pas disponible ici — tapez les chiffres du code-barres à la place.", lookingUp:"Recherche…", offName:"Produit scanné", offNoIng:"Pas encore de liste d'ingrédients dans la base pour ce produit — collez plutôt les ingrédients de l'étiquette.",
    offNotFound:"Ce code-barres n'est pas encore dans la base — nous ajoutons encore des aliments et des cosmétiques. Collez les ingrédients de l'étiquette pour obtenir un score, ou essayez le nom du produit.", nfPaste:"Coller les ingrédients", nfName:"Rechercher par nom du produit", srcLabel:"Source :", offNotFoundStore:"Cela ressemble à un code-barres imprimé par le magasin (comptoir frais / traiteur) — ils ne sont dans aucune base de produits. Vérifiez l'étiquette imprimée, ou collez ses ingrédients à la place.", nutriScore:"Score nutritionnel", nutriScoreComputed:"Score nutritionnel (méthode Nutri-Score)", catAdd:"Additifs et produits chimiques", catSugar:"Sucres ajoutés",
    catFat:"Graisses et transformation", iron:"Fer", ironPerServing:"par portion", ironPer100g:"pour 100 g", calories:"Calories", caloriesPerServing:"par portion", caloriesPer100g:"pour 100 g", caloriesDayShare:"≈ {p}% d'une journée de 2 000 calories", caloriesWholePackage:"Paquet entier", caloriesServings:"{n} portions",
    ironDV:"{p}% de la valeur quotidienne", ironNone:"Fer : non indiqué pour ce produit", lvlLow:"FAIBLE", lvlMed:"MOYEN",
    lvlHigh:"ÉLEVÉ", styleLbl:"Style",
    whoLbl:"Qui va manger ?", nobody:"Personne", familyBtn:"Famille", familyTitle:"Famille",
    familyDesc:"Jusqu'à 3 personnes, enregistré sur cet appareil uniquement. Choisissez les allergènes que chaque personne doit éviter, puis touchez son nom en haut avant de vérifier un aliment.", personLbl:"Personne", namePh:"Nom (ex. Papa)", watchLbl:"Surveiller ces allergènes :",
    listenBtn:"Écouter", shareBtn:"Partager", copied:"Copié !", swapTitle:"Meilleur choix",
    forTxt:"Pour {n} : contient {a}.", highSugar:"Beaucoup de sucre", highAdd:"Beaucoup d'additifs", highFat:"Beaucoup de graisse",
    flaggedN:"{n} ingrédients signalés.", swapSoda:"Eau pétillante ou eau plate — les mêmes bulles, sans le sucre.", swapChips:"Du pop-corn nature fait à l'air chaud avec une pincée de sel.",
    swapSugarGeneric:"Cherchez le même aliment sans sucre ajouté — vérifiez sur l'étiquette le sucre, les sirops et les jus.", swapAddGeneric:"Cherchez une version avec une courte liste d'ingrédients que vous reconnaissez.", swapFatGeneric:"Cherchez une version sans huiles partiellement hydrogénées ni huile de palme.",
    pastedLbl:"Étiquette d'aliment", tabHome:"Accueil", tabFood:"Aliment", tabAllergy:"Allergie",
    prodPh:"Tapez le nom d'un produit…", prodGo:"Vérifier", prodNote:"La recherche par nom vérifie les produits de départ intégrés. Les scans de codes-barres cherchent dans toute la base Open Food Facts.", prodMiss:"Pas encore dans le jeu de test — collez plutôt ses ingrédients ci-dessous.",
    lookupPh:"Rechercher un ingrédient…", lookupBtn:"Rechercher", ingListTitle:"Ingrédients de cette étiquette — touchez-en un", flaggedWord:"Signalé",
    allergenWord:"Allergène majeur", unknownWord:"Pas dans le dictionnaire de départ", allergenWhat:"L'un des 9 grands allergènes alimentaires.",
    allergenReason:"Les personnes allergiques doivent éviter les aliments qui contiennent {a} — cet allergène doit être déclaré sur les étiquettes des aliments.", unknownWhat:"Pas encore dans notre dictionnaire de départ.", unknownReason:"Nous n'avons pas encore de fiche pour celui-ci. Aucun souci enregistré n'est pas une garantie — vérifiez l'étiquette officielle en cas de doute.",
    acctTitle:"Compte", acctFreeNote:"Formule gratuite — 3 scans gratuits. Créez un compte gratuit pour commencer un essai Premium de 7 jours.", createAcct:"Créer un compte gratuit", signInBtn:"Se connecter",
    signOutBtn:"Se déconnecter", upgradeBtn:"Passer au supérieur", authCreateTitle:"Créez votre compte gratuit", authSigninTitle:"Se connecter",
    authDesc:"Un compte gratuit commence un essai Premium de 7 jours. Votre mot de passe est conservé uniquement sous forme de code brouillé — jamais en clair.", acctFirstNote:"Créez d'abord votre compte gratuit — votre formule s'y rattache dès que vous payez.", supportLine:"Des questions ou un problème avec votre abonnement ? Écrivez-nous : scanthisitem@gmail.com", emailPh:"Adresse e-mail", passPh:"Mot de passe (8+ caractères)", authGoCreate:"Créer le compte",
    authGoSignin:"Se connecter", authToSignin:"Vous avez déjà un compte ? Connectez-vous", authToCreate:"Nouveau ici ? Créez un compte gratuit", planFree:"GRATUIT",
    planTrial:"ESSAI", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Il vous reste {d} jour(s) d'essai Premium",
    planUntil:"Formule active jusqu'au {d}", premiumTitle:"Formules Scan This Item", premiumDesc:"La formule gratuite vous donne 3 scans gratuits. Les formules payantes suppriment la limite et ajoutent le grand historique, les favoris illimités et la recherche par nom dans toute la bibliothèque — et la formule Premium ajoute le scan de cosmétiques.", payOk:"Paiement confirmé — votre formule est maintenant active. Merci !", payFail:"Nous n'avons pas encore pu confirmer ce paiement. Si vous avez payé, il se liera à votre connexion — ou contactez-nous et nous réglerons cela.", testBanner:"🧪 MODE TEST — le paiement est un emplacement en attendant la connexion des paiements. Aucun paiement réel n'est prélevé.", limitHit:"Vous avez utilisé vos 3 scans gratuits — passez en illimité avec une des formules ci-dessous.", promoTitle:"Vous avez un code ?", promoPh:"Entrez votre code", promoBtn:"Utiliser le code", promoOk:"Code appliqué — scans illimités jusqu'au {d}. Bon scan !", promoBad:"Ce code ne fonctionne pas — vérifiez l'orthographe et réessayez.", promoActive:"Votre code est actif — scans illimités jusqu'au {d}.", promoUsed:"Ce code a déjà été utilisé — chaque code cadeau ne fonctionne qu'une seule fois.", followUs:"Suivez-nous", updatesLink:"Nouveautés", catBeauty:"Cosmétiques", catBeer:"Bière / Vin", cosmeticsTitle:"Cosmétiques", beautyScore:"Score beauté", beautyNoScore:"Aucun score", beautyDisclaimer:"Ceci est une information sur les ingrédients, pas un avis médical.", cosmeticsIng:"Ingrédients (INCI)", cosmeticsLocked:"Le scan de cosmétiques est inclus dans la formule Premium ($20/an).", cosmeticsNotFound:"Ce code-barres n'est pas encore dans la base gratuite Open Beauty Facts.", cosmeticsCoverage:"La recherche de cosmétiques couvre un ensemble limité de produits, issus de la base de données Open Beauty Facts et de fiches que nous vérifions à partir de l'étiquette physique. Nous en ajoutons régulièrement de nouvelles — de nombreux produits ne sont pas encore répertoriés.", premiumCosmeticsNote:"Premium ajoute la recherche de cosmétiques pour un ensemble limité de produits. Nous vérifions chaque fiche cosmétique à partir de l'étiquette physique et en ajoutons régulièrement de nouvelles — de nombreux produits ne sont pas encore répertoriés. La couverture alimentaire est la base de données complète.", refTitle:"Parrainez et gagnez", refCount:"{x} sur 10 — encore {n} amis et votre année gratuite se débloque", refOne:"{x} sur 10 — encore 1 ami et votre année gratuite se débloque", refDone:"C'est fait — votre année gratuite est débloquée !", refUntil:"Scans illimités jusqu'au {d}", refYourLink:"Votre lien", refCopyLink:"Copier le lien", refShareInvite:"Partagez votre lien", refQrNote:"Ou laissez un ami scanner votre code", refInviteText:"J'utilise Scan This Item — scannez n'importe quel code-barres et voyez ce que contient votre nourriture. Essayez-le gratuitement avec mon lien : {link}", refShareScore:"Partager ce score", refScoreText:"J'ai scanné {name} — {score}/100 sur Scan This Item {link}", testBanner:"🧪 MODE TEST — le paiement est un emplacement en attendant la connexion des paiements. Aucun paiement réel n'est prélevé.", limitHit:"Vous avez utilisé vos 3 scans gratuits — passez en illimité avec une des formules ci-dessous.", promoTitle:"Vous avez un code ?", promoPh:"Entrez votre code", promoBtn:"Utiliser le code", promoOk:"Code appliqué — scans illimités jusqu'au {d}. Bon scan !", promoBad:"Ce code ne fonctionne pas — vérifiez l'orthographe et réessayez.", promoActive:"Votre code est actif — scans illimités jusqu'au {d}.",
    stdF1:"Recherche par nom dans toute la bibliothèque", stdF2:"Historique jusqu'à 300 scans", stdF3:"★ favoris illimités", stdF4:"Nécessite internet",
    offF1:"Tout ce qu'il y a dans Standard", offF2:"Scan de cosmétiques — beauté et soins", offF3:"Listes complètes d’ingrédients des cosmétiques", offF4:"De la base de données Open Beauty Facts", offF5:"Find My Beer & Wine — la recherche de bières et de vins",
    getStandard:"Obtenir Standard", getStandard6:"Obtenir Standard — $6/6 mois", getStandard12:"Obtenir Standard — $10/an", getPremium:"Obtenir Premium — $20/an", upgradePremium:"Passer à Premium — $20/an", currentPlanBtn:"Formule actuelle",
    rcptTitle:"Scanner de reçus — supplément", rcptBtn:"Bientôt disponible", rcptScanTitle:"Scanner mon reçu",
    rcptBadge:"NOUVEAU — EN TEST", rcptScanDesc:"Prenez une photo de votre reçu de courses et Scan This Item recherche chaque article en une fois et affiche les données d'étiquette de chacun. La photo est lue directement sur votre téléphone ; elle n'est jamais envoyée ni conservée.", rcptScanBtn:"Scanner mon reçu", rcptCamBtn:"Prendre une photo", rcptGalBtn:"Choisir parmi mes photos", rcptReading:"Lecture de votre reçu…",
    rcptChecking:"Vérification de {n} articles…", rcptNoItems:"Impossible de lire des articles sur cette photo. Essayez une photo plus à plat, avec une bonne lumière et le reçu remplissant le cadre. Votre scan de démo gratuit n'a pas été utilisé.", rcptSummary:"{n} articles vérifiés · {k} à examiner", rcptNotMatched:"{u} sans correspondance",
    rcptUnmatched:"Sans correspondance — vérifiez celui-ci vous-même", rcptRollup:"Pour {n} — {a} : {list}", rcptMatchedAs:"Correspond à : {n}", rcptHistName:"Reçu — {n} articles",
    rcptDemoNote:"Vous avez 1 scan de reçu de démo gratuit — touchez le bouton et choisissez une photo du reçu.", rcptDemoUsed:"Votre scan de reçu de démo gratuit est utilisé.", rcptGateAddon:"Les scans de reçus sont le supplément de +$5/an pour les membres Standard et Premium. Il arrive avec la sortie complète des reçus — pas encore achetable.", rcptErr:"Quelque chose s'est mal passé en lisant cette photo. Veuillez réessayer.",
    checkoutStd:"Standard — $6 pour 6 mois ou $10 pour un an (mode test)", checkoutPrm:"Premium — $20 pour 12 mois (mode test)", checkoutUpg:"Passer à Premium — $20 pour 12 mois (mode test). En mode test, le changement est immédiat et commence une nouvelle année.", payTestBtn:"Payer — MODE TEST",
    ccNote:"Paiement de test uniquement — cette carte est la carte de test publique de Stripe. Rien n'est facturé.", packTitle:"Pack hors ligne", packDesc:"Toute la bibliothèque Scan This Item, enregistrée sur cet appareil. Une fois téléchargée, les vérifications de codes-barres fonctionnent sans aucun internet.", packBtn:"Télécharger le pack hors ligne",
    packHave:"Pack hors ligne sur cet appareil : {n} produits · mis à jour le {d}", packNone:"Pas encore de pack hors ligne sur cet appareil.", packLocked:"Le pack hors ligne est inclus dans la formule Premium ($20/an).", packFail:"Le téléchargement a échoué — vérifiez votre connexion et réessayez.",
    histCapFree:"La formule gratuite garde vos 25 derniers scans et 5 ★ favoris.", histCapPremium:"Premium : historique jusqu'à 300 scans, ★ favoris illimités.", favCap:"La formule gratuite garde 5 ★ favoris — Premium les rend illimités.", prodMissPremium:"La recherche par nom dans toute la bibliothèque est une fonction Premium — le scan de codes-barres reste gratuit. Créez un compte gratuit pour essayer Premium pendant 7 jours.",
    libSearching:"Recherche dans la bibliothèque…", libNone:"Rien dans la bibliothèque ne correspond encore à ce nom — essayez plutôt le code-barres.", offOfflineMiss:"Vous êtes hors ligne et ce code-barres n'est pas dans votre pack hors ligne. Il sera vérifié en direct quand vous serez de nouveau en ligne." },
  de: { backToSignin:"Zurück zur Anmeldung", confirmPwLbl:"Neues Passwort bestätigen", errInvalidEmail:"Diese E-Mail-Adresse sieht nicht richtig aus.", errOrigin:"Diese Anfrage wurde blockiert. Öffnen Sie scanthisitem.com direkt und versuchen Sie es erneut.", errRateLimited:"Zu viele Versuche — warten Sie einige Minuten und versuchen Sie es erneut.", errServer:"Auf unserer Seite ist etwas schiefgelaufen — bitte versuchen Sie es gleich noch einmal.", forgotPw:"Passwort vergessen?", newPwLbl:"Neues Passwort", pwHint:"Passwörter müssen mindestens 8 Zeichen lang sein.", resetGo:"Neues Passwort speichern", resetInvalid:"Dieser Link zum Zurücksetzen ist ungültig oder abgelaufen. Fordern Sie auf der Anmeldeseite einen neuen an.", resetManual:"Der E-Mail-Versand ist noch nicht eingerichtet, daher wurde kein Link gesendet. Schreiben Sie an scanthisitem@gmail.com, und wir setzen Ihr Passwort von Hand zurück.", resetMismatch:"Die beiden Passwörter stimmen nicht überein.", resetPrompt:"Geben Sie die E-Mail Ihres Kontos ein, und wir senden Ihnen einen Link zum Zurücksetzen Ihres Passworts.", resetSend:"Link per E-Mail senden", resetSent:"Wenn zu dieser E-Mail ein Konto gehört, ist ein Link zum Zurücksetzen unterwegs. Wenn innerhalb weniger Minuten keine E-Mail ankommt, prüfen Sie den Spam-Ordner oder schreiben Sie an scanthisitem@gmail.com für ein manuelles Zurücksetzen.", resetSuccess:"Ihr Passwort wurde geändert. Melden Sie sich mit Ihrem neuen Passwort an.", resetTitle:"Passwort zurücksetzen", basisNote:"Basierend auf den Etikettdaten dieses Produkts — Zutaten und deklarierte Allergene.", sourceLbl:"Quelle", saferEnd:"Weniger Markierungen", riskEnd:"Mehr Markierungen", noAllergens:"In den Etikettdaten dieses Produkts sind keine Allergene deklariert.", stillDesc:"Über dem Datum — wie lange hält es sich noch?", swapCandy:"Frisches Obst — ein Apfel, eine Banane oder eine Handvoll Beeren.", swapChoc:"Frische Beeren oder Apfelscheiben mit einer Prise Zimt.", okWord:"Nicht markiert", okReason:"Nichts auf unserer Markierungsliste entspricht dieser Zutat.", howLink:"So prüfen wir", whatsLink:"Was ist in Ihrem Essen?", title:"Scan This Item", moreWays:"Weitere Prüfmöglichkeiten", subsBtn:"Abo", headline:"Food Label Scanner", subtitle:"Scan This Item scannt den Barcode und antwortet in einfachen Worten.", language:"Sprache",
    histTitle:"Scan-Verlauf", histNote:"Nur auf diesem Gerät gespeichert. Tippen Sie auf ★, um einen Favoriten zu behalten — tippen Sie auf einen Eintrag, um ihn erneut zu prüfen.", histEmpty:"Noch keine Scans. Scannen Sie einen Barcode, und er erscheint hier.", histClear:"Verlauf löschen (★ Favoriten bleiben)",
    foodTitle:"Lebensmittel-Analyse", foodDesc:"Was steckt wirklich in diesem Etikett?", dairyNote:"Prüfen Sie Ihr eigenes Essen auf Milchprodukte oder Allergene?", foodPh:"Fügen Sie die Zutatenliste eines beliebigen Etiketts ein…",
    sampleCandy:"Probieren: Süßigkeiten", sampleSoda:"Probieren: Limonade", sampleYogurt:"Probieren: Naturjoghurt", analyze:"Analysieren",
    clean:"SAUBER", some:"EINIGE WARNUNGEN", many:"VIELE WARNUNGEN", flagsTitle:"Markierte Zutaten",
    allergensTitle:"Gefundene Allergene", sugarsLine:"Gefundene Namen für zugesetzten Zucker", noFlags:"In diesem Etikett wurde nichts von unserer Warnliste gefunden.", allergensIncomplete:"In diesem Datenbankeintrag nicht angegeben", foodFooter:"Starterliste zum Testen — keine medizinische Beratung.", regionLbl:"Wählen Sie Ihre Region", regionUS:"Vereinigte Staaten",
    regionCA:"Kanada", regionAU:"Australien", regionUK:"Vereinigtes Königreich", regionFR:"Frankreich",
    regionDE:"Deutschland", regionES:"Spanien", regionWorld:"Welt (überall sonst)", scanBtn:"BARCODE SCANNEN",
    recallsBtn:"Rückrufe", recallsDesc:"Warnungen zu Lebensmittelrückrufen.", stillBtn:"Noch gut?",
    allergiesBtn:"Allergien", scanNote:"Scannen Sie einen Barcode, tippen Sie einen Produktnamen oder fügen Sie Zutaten ein. Gescannte Barcodes werden live in der kostenlosen Open-Food-Facts-Datenbank nachgeschlagen.",
    scanTitle:"Barcode scannen", scanClose:"Schließen", barcodePh:"Tippen Sie die Barcode-Nummern…", barcodeGo:"Nachschlagen",
    camOff:"Kamera-Scannen ist hier nicht verfügbar — tippen Sie stattdessen die Barcode-Nummern.", lookingUp:"Suche läuft…", offName:"Gescanntes Produkt", offNoIng:"Für dieses Produkt gibt es noch keine Zutatenliste in der Datenbank — fügen Sie stattdessen die Zutaten vom Etikett ein.",
    offNotFound:"Dieser Barcode ist noch nicht in der Datenbank — wir fügen noch Lebensmittel und Kosmetik hinzu. Fügen Sie die Zutaten vom Etikett ein, um eine Bewertung zu erhalten, oder versuchen Sie den Produktnamen.", nfPaste:"Zutaten einfügen", nfName:"Nach Produktnamen suchen", srcLabel:"Quelle:", offNotFoundStore:"Das sieht aus wie ein vom Geschäft gedruckter Barcode (Frischetheke / Feinkost) — die stehen in keiner Produktdatenbank. Prüfen Sie das gedruckte Etikett oder fügen Sie stattdessen seine Zutaten ein.", nutriScore:"Nährwert-Score", nutriScoreComputed:"Nährwert-Score (Nutri-Score-Methode)", catAdd:"Zusatzstoffe & Chemikalien", catSugar:"Zugesetzter Zucker",
    catFat:"Fette & Verarbeitung", iron:"Eisen", ironPerServing:"pro Portion", ironPer100g:"pro 100 g", calories:"Kalorien", caloriesPerServing:"pro Portion", caloriesPer100g:"pro 100 g", caloriesDayShare:"≈ {p}% eines Tages mit 2.000 Kalorien", caloriesWholePackage:"Ganze Packung", caloriesServings:"{n} Portionen",
    ironDV:"{p}% des Tageswerts", ironNone:"Eisen: für dieses Produkt nicht angegeben", lvlLow:"NIEDRIG", lvlMed:"MITTEL",
    lvlHigh:"HOCH", styleLbl:"Stil",
    whoLbl:"Wer isst?", nobody:"Niemand", familyBtn:"Familie", familyTitle:"Familie",
    familyDesc:"Bis zu 3 Personen, nur auf diesem Gerät gespeichert. Wählen Sie die Allergene, die jede Person meiden muss, und tippen Sie dann oben auf ihren Namen, bevor Sie ein Lebensmittel prüfen.", personLbl:"Person", namePh:"Name (z. B. Papa)", watchLbl:"Diese Allergene beachten:",
    listenBtn:"Anhören", shareBtn:"Teilen", copied:"Kopiert!", swapTitle:"Bessere Wahl",
    forTxt:"Für {n}: enthält {a}.", highSugar:"Viel Zucker", highAdd:"Viele Zusatzstoffe", highFat:"Viel Fett",
    flaggedN:"{n} Zutaten markiert.", swapSoda:"Sprudelwasser oder stilles Wasser — dieselbe Kohlensäure, ohne den Zucker.", swapChips:"Naturbelassenes, luftgepopptes Popcorn mit einer Prise Salz.",
    swapSugarGeneric:"Suchen Sie dasselbe Lebensmittel ohne zugesetzten Zucker — achten Sie auf dem Etikett auf Zucker, Sirupe und Säfte.", swapAddGeneric:"Suchen Sie eine Version mit einer kurzen Zutatenliste, die Sie kennen.", swapFatGeneric:"Suchen Sie eine Version ohne teilweise gehärtete Öle oder Palmöl.",
    pastedLbl:"Lebensmitteletikett", tabHome:"Start", tabFood:"Essen", tabAllergy:"Allergie",
    prodPh:"Tippen Sie einen Produktnamen…", prodGo:"Prüfen", prodNote:"Die Namenssuche prüft die eingebauten Starterprodukte. Barcode-Scans durchsuchen die ganze Open-Food-Facts-Datenbank.", prodMiss:"Noch nicht im Testsatz — fügen Sie stattdessen unten seine Zutaten ein.",
    lookupPh:"Eine Zutat nachschlagen…", lookupBtn:"Nachschlagen", ingListTitle:"Zutaten in diesem Etikett — tippen Sie eine an", flaggedWord:"Markiert",
    allergenWord:"Wichtiges Allergen", unknownWord:"Nicht im Starter-Wörterbuch", allergenWhat:"Eines der 9 großen Lebensmittelallergene.",
    allergenReason:"Menschen mit einer Allergie gegen {a} müssen es meiden — es muss auf Lebensmitteletiketten angegeben werden.", unknownWhat:"Noch nicht in unserem Starter-Wörterbuch.", unknownReason:"Wir haben noch keine Karte dafür. Kein eingetragenes Bedenken ist keine Garantie — prüfen Sie im Zweifel das offizielle Etikett.",
    acctTitle:"Konto", acctFreeNote:"Kostenloser Plan — 3 kostenlose Scans. Erstellen Sie ein kostenloses Konto, um eine 7-tägige Premium-Testphase zu starten.", createAcct:"Kostenloses Konto erstellen", signInBtn:"Anmelden",
    signOutBtn:"Abmelden", upgradeBtn:"Upgrade", authCreateTitle:"Erstellen Sie Ihr kostenloses Konto", authSigninTitle:"Anmelden",
    authDesc:"Ein kostenloses Konto startet eine 7-tägige Premium-Testphase. Ihr Passwort wird nur als verschlüsselter Hash gespeichert — niemals im Klartext.", acctFirstNote:"Erstellen Sie zuerst Ihr kostenloses Konto — Ihr Plan wird ihm zugeordnet, sobald Sie bezahlen.", supportLine:"Fragen oder ein Problem mit Ihrem Abo? Schreiben Sie uns: scanthisitem@gmail.com", emailPh:"E-Mail-Adresse", passPh:"Passwort (8+ Zeichen)", authGoCreate:"Konto erstellen",
    authGoSignin:"Anmelden", authToSignin:"Haben Sie schon ein Konto? Melden Sie sich an", authToCreate:"Neu hier? Erstellen Sie ein kostenloses Konto", planFree:"KOSTENLOS",
    planTrial:"TESTPHASE", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Noch {d} Tag(e) Premium-Testphase übrig",
    planUntil:"Plan aktiv bis {d}", premiumTitle:"Scan This Item Pläne", premiumDesc:"Der kostenlose Plan gibt Ihnen 3 kostenlose Scans. Die bezahlten Pläne heben das Limit auf und fügen den großen Verlauf, unbegrenzte Favoriten und die Namenssuche in der ganzen Bibliothek hinzu — und der Premium-Plan fügt Kosmetik-Scans hinzu.", payOk:"Zahlung bestätigt — Ihr Plan ist jetzt aktiv. Danke!", payFail:"Wir konnten diese Zahlung noch nicht bestätigen. Wenn Sie bezahlt haben, wird sie beim Anmelden verknüpft — oder kontaktieren Sie uns, wir klären das.", testBanner:"🧪 TESTMODUS — die Kasse ist ein Platzhalter, solange die Zahlungen verbunden werden. Es wird keine echte Zahlung abgebucht.", limitHit:"Sie haben Ihre 3 kostenlosen Scans aufgebraucht — scannen Sie mit einem der Pläne unten unbegrenzt.", promoTitle:"Haben Sie einen Code?", promoPh:"Code eingeben", promoBtn:"Code einlösen", promoOk:"Code angewendet — unbegrenzte Scans bis {d}. Viel Spaß beim Scannen!", promoBad:"Dieser Code funktioniert nicht — prüfen Sie die Schreibweise und versuchen Sie es erneut.", promoActive:"Ihr Code ist aktiv — unbegrenzte Scans bis {d}.", promoUsed:"Dieser Code wurde bereits verwendet — jeder Geschenkcode funktioniert nur einmal.", followUs:"Folgen Sie uns", updatesLink:"Neuigkeiten", catBeauty:"Kosmetik", catBeer:"Bier / Wein", cosmeticsTitle:"Kosmetik", beautyScore:"Beauty-Score", beautyNoScore:"Kein Score", beautyDisclaimer:"Dies ist eine Information über Inhaltsstoffe, keine medizinische Beratung.", cosmeticsIng:"Zutaten (INCI)", cosmeticsLocked:"Kosmetik-Scans sind im Premium-Plan enthalten ($20/Jahr).", cosmeticsNotFound:"Dieser Barcode ist noch nicht in der kostenlosen Open Beauty Facts Datenbank.", cosmeticsCoverage:"Die Kosmetiksuche deckt eine begrenzte Auswahl von Produkten ab, die aus der Open Beauty Facts-Datenbank und aus Einträgen stammen, die wir anhand des physischen Etiketts überprüfen. Wir fügen stetig neue hinzu — viele Produkte sind noch nicht aufgeführt.", premiumCosmeticsNote:"Premium fügt die Kosmetiksuche für eine begrenzte Auswahl von Produkten hinzu. Wir überprüfen jeden Kosmetik-Eintrag anhand des physischen Etiketts und fügen stetig neue hinzu — viele Produkte sind noch nicht aufgeführt. Die Lebensmittelabdeckung ist die vollständige Datenbank.", refTitle:"Empfehlen & verdienen", refCount:"{x} von 10 — noch {n} Freunde und Ihr Gratisjahr wird freigeschaltet", refOne:"{x} von 10 — noch 1 Freund und Ihr Gratisjahr wird freigeschaltet", refDone:"Geschafft — Ihr Gratisjahr ist freigeschaltet!", refUntil:"Unbegrenzte Scans bis {d}", refYourLink:"Ihr Link", refCopyLink:"Link kopieren", refShareInvite:"Link teilen", refQrNote:"Oder lassen Sie einen Freund Ihren Code scannen", refInviteText:"Ich nutze Scan This Item — scannen Sie einen beliebigen Lebensmittel-Barcode und sehen Sie, was in Ihrem Essen steckt. Kostenlos testen mit meinem Link: {link}", refShareScore:"Dieses Ergebnis teilen", refScoreText:"Ich habe {name} gescannt — {score}/100 bei Scan This Item {link}", testBanner:"🧪 TESTMODUS — die Kasse ist ein Platzhalter, solange die Zahlungen verbunden werden. Es wird keine echte Zahlung abgebucht.", limitHit:"Sie haben Ihre 3 kostenlosen Scans aufgebraucht — scannen Sie mit einem der Pläne unten unbegrenzt.", promoTitle:"Haben Sie einen Code?", promoPh:"Code eingeben", promoBtn:"Code einlösen", promoOk:"Code angewendet — unbegrenzte Scans bis {d}. Viel Spaß beim Scannen!", promoBad:"Dieser Code funktioniert nicht — prüfen Sie die Schreibweise und versuchen Sie es erneut.", promoActive:"Ihr Code ist aktiv — unbegrenzte Scans bis {d}.",
    stdF1:"Namenssuche in der ganzen Bibliothek", stdF2:"Verlauf bis zu 300 Scans", stdF3:"Unbegrenzte ★ Favoriten", stdF4:"Braucht Internet",
    offF1:"Alles aus Standard", offF2:"Kosmetik-Scans — Schönheit & Pflege", offF3:"Vollständige Zutatenlisten für Kosmetik", offF4:"Aus der Open Beauty Facts Datenbank", offF5:"Find My Beer & Wine — die Bier- & Weinsuche",
    getStandard:"Standard holen", getStandard6:"Standard holen — $6/6 Monate", getStandard12:"Standard holen — $10/Jahr", getPremium:"Premium holen — $20/Jahr", upgradePremium:"Auf Premium upgraden — $20/Jahr", currentPlanBtn:"Aktueller Plan",
    rcptTitle:"Belegscanner — Zusatz", rcptBtn:"Kommt bald", rcptScanTitle:"Meinen Beleg scannen",
    rcptBadge:"NEU — IM TEST", rcptScanDesc:"Machen Sie ein Foto Ihres Einkaufsbelegs, und Scan This Item sucht jeden Artikel darauf auf einmal und zeigt die Etikettendaten zu jedem Artikel. Das Foto wird direkt auf Ihrem Telefon gelesen; es wird nie hochgeladen oder gespeichert.", rcptScanBtn:"Meinen Beleg scannen", rcptCamBtn:"Foto aufnehmen", rcptGalBtn:"Aus meinen Fotos wählen", rcptReading:"Ihr Beleg wird gelesen…",
    rcptChecking:"{n} Artikel werden geprüft…", rcptNoItems:"Aus diesem Foto konnten keine Artikel gelesen werden. Versuchen Sie ein flacheres Foto mit gutem Licht, bei dem der Beleg das Bild ausfüllt. Ihr kostenloser Demo-Scan wurde nicht verbraucht.", rcptSummary:"{n} Artikel geprüft · {k} brauchen einen Blick", rcptNotMatched:"{u} ohne Treffer",
    rcptUnmatched:"Kein Treffer — prüfen Sie diesen selbst", rcptRollup:"Für {n} — {a}: {list}", rcptMatchedAs:"Treffer: {n}", rcptHistName:"Beleg — {n} Artikel",
    rcptDemoNote:"Sie haben 1 kostenlosen Demo-Belegscan — tippen Sie auf den Knopf und wählen Sie ein Foto des Belegs.", rcptDemoUsed:"Ihr kostenloser Demo-Belegscan ist verbraucht.", rcptGateAddon:"Belegscans sind der Zusatz für +$5/Jahr für Standard- und Premium-Mitglieder. Er kommt mit der vollständigen Beleg-Version — noch nicht kaufbar.", rcptErr:"Beim Lesen dieses Fotos ist etwas schiefgegangen. Bitte versuchen Sie es erneut.",
    checkoutStd:"Standard — $6 für 6 Monate oder $10 für ein Jahr (Testmodus)", checkoutPrm:"Premium — $20 für 12 Monate (Testmodus)", checkoutUpg:"Upgrade auf Premium — $20 für 12 Monate (Testmodus). Im Testmodus ist der Wechsel sofort und startet ein frisches Jahr.", payTestBtn:"Bezahlen — TESTMODUS",
    ccNote:"Nur Testkasse — diese Karte ist Stripes öffentliche Testkarte. Es wird nichts abgebucht.", packTitle:"Offline-Paket", packDesc:"Die ganze Bibliothek von Scan This Item, auf diesem Gerät gespeichert. Sobald sie heruntergeladen ist, funktionieren Barcode-Prüfungen ganz ohne Internet.", packBtn:"Offline-Paket herunterladen",
    packHave:"Offline-Paket auf diesem Gerät: {n} Produkte · aktualisiert am {d}", packNone:"Noch kein Offline-Paket auf diesem Gerät.", packLocked:"Das Offline-Paket ist im Premium-Plan enthalten ($20/Jahr).", packFail:"Download fehlgeschlagen — prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
    histCapFree:"Der kostenlose Plan behält Ihre letzten 25 Scans und 5 ★ Favoriten.", histCapPremium:"Premium: Verlauf bis zu 300 Scans, unbegrenzte ★ Favoriten.", favCap:"Der kostenlose Plan behält 5 ★ Favoriten — Premium macht sie unbegrenzt.", prodMissPremium:"Die Namenssuche in der ganzen Bibliothek ist eine Premium-Funktion — Barcode-Scannen bleibt kostenlos. Erstellen Sie ein kostenloses Konto und testen Sie Premium 7 Tage.",
    libSearching:"Bibliothek wird durchsucht…", libNone:"Noch nichts in der Bibliothek passt zu diesem Namen — versuchen Sie stattdessen den Barcode.", offOfflineMiss:"Sie sind offline, und dieser Barcode ist nicht in Ihrem Offline-Paket. Er wird live geprüft, sobald Sie wieder online sind." },
  pt: { backToSignin:"Voltar para entrar", confirmPwLbl:"Confirmar a nova senha", errInvalidEmail:"Esse endereço de e-mail não parece correto.", errOrigin:"Esta solicitação foi bloqueada. Abra scanthisitem.com diretamente e tente de novo.", errRateLimited:"Tentativas demais — espere alguns minutos e tente de novo.", errServer:"Algo deu errado do nosso lado — tente de novo em instantes.", forgotPw:"Esqueceu a senha?", newPwLbl:"Nova senha", pwHint:"As senhas devem ter pelo menos 8 caracteres.", resetGo:"Salvar a nova senha", resetInvalid:"Este link de redefinição é inválido ou expirou. Solicite um novo na página de entrada.", resetManual:"O envio de e-mails ainda não está configurado, por isso nenhum link foi enviado. Escreva para scanthisitem@gmail.com e redefiniremos sua senha manualmente.", resetMismatch:"As duas senhas não coincidem.", resetPrompt:"Digite o e-mail da sua conta e enviaremos um link para redefinir sua senha.", resetSend:"Enviar o link por e-mail", resetSent:"Se esse e-mail tiver uma conta, um link de redefinição está a caminho. Se nenhum e-mail chegar em alguns minutos, verifique o spam ou escreva para scanthisitem@gmail.com para uma redefinição manual.", resetSuccess:"Sua senha foi alterada. Entre com sua nova senha.", resetTitle:"Redefinir sua senha", basisNote:"Com base nos dados do rótulo deste produto — ingredientes e alérgenos declarados.", sourceLbl:"Fonte", saferEnd:"Menos sinalizações", riskEnd:"Mais sinalizações", noAllergens:"Nenhum alérgeno é declarado nos dados do rótulo deste produto.", stillDesc:"Fora do prazo — por quanto tempo ainda se conserva?", swapCandy:"Fruta fresca — uma maçã, uma banana ou um punhado de frutas vermelhas.", swapChoc:"Frutas vermelhas frescas ou fatias de maçã com uma pitada de canela.", okWord:"Não sinalizado", okReason:"Nada na nossa lista de sinalizações corresponde a este ingrediente.", howLink:"Como verificamos", whatsLink:"O que há na sua comida?", title:"Scan This Item", moreWays:"Mais formas de verificar", subsBtn:"Assinatura", headline:"Food Label Scanner", subtitle:"O Scan This Item lê o código de barras e responde em palavras simples.", language:"Idioma",
    histTitle:"Histórico de leituras", histNote:"Guardado apenas neste dispositivo. Toque em ★ para manter um favorito — toque num item para o verificar outra vez.", histEmpty:"Ainda não há leituras. Leia um código de barras e ele aparecerá aqui.", histClear:"Limpar histórico (mantém os ★ favoritos)",
    foodTitle:"Analisador de Alimentos", foodDesc:"O que está realmente neste rótulo?", dairyNote:"A verificar laticínios ou alergénios na sua própria comida?", foodPh:"Cole a lista de ingredientes de qualquer rótulo…",
    sampleCandy:"Experimentar: Doces", sampleSoda:"Experimentar: Refrigerante", sampleYogurt:"Experimentar: Iogurte natural", analyze:"Analisar",
    clean:"LIMPO", some:"ALGUNS ALERTAS", many:"MUITOS ALERTAS", flagsTitle:"Ingredientes sinalizados",
    allergensTitle:"Alergénios encontrados", sugarsLine:"Nomes de açúcar adicionado encontrados", noFlags:"Nada da nossa lista de alertas foi encontrado neste rótulo.", allergensIncomplete:"Não fornecido neste registro da base de dados", foodFooter:"Lista inicial para testes — não é aconselhamento médico.", regionLbl:"Selecione a sua região", regionUS:"Estados Unidos",
    regionCA:"Canadá", regionAU:"Austrália", regionUK:"Reino Unido", regionFR:"França",
    regionDE:"Alemanha", regionES:"Espanha", regionWorld:"Mundo (todos os outros lugares)", scanBtn:"LER CÓDIGO DE BARRAS",
    recallsBtn:"Recolhas", recallsDesc:"Alertas de recolha de alimentos.", stillBtn:"Ainda está bom?",
    allergiesBtn:"Alergias", scanNote:"Leia um código de barras, escreva o nome de um produto ou cole os ingredientes. Os códigos lidos são procurados ao vivo na base de dados gratuita Open Food Facts.",
    scanTitle:"Ler um código de barras", scanClose:"Fechar", barcodePh:"Escreva os números do código…", barcodeGo:"Procurar",
    camOff:"A leitura com a câmara não está disponível aqui — escreva os números do código.", lookingUp:"A procurar…", offName:"Produto lido", offNoIng:"Ainda não há lista de ingredientes na base de dados para este produto — cole os ingredientes do rótulo.",
    offNotFound:"Esse código ainda não está na base de dados — ainda estamos adicionando alimentos e cosméticos. Cole os ingredientes do rótulo para obter uma pontuação, ou experimente o nome do produto.", nfPaste:"Colar os ingredientes", nfName:"Pesquisar pelo nome do produto", srcLabel:"Fonte:", offNotFoundStore:"Isso parece um código impresso pela loja (balcão de frescos / charcutaria) — esses não estão em nenhuma base de dados de produtos. Verifique o rótulo impresso ou cole os ingredientes dele.", nutriScore:"Pontuação nutricional", nutriScoreComputed:"Pontuação nutricional (método Nutri-Score)", catAdd:"Aditivos e Químicos", catSugar:"Açúcares Adicionados",
    catFat:"Gorduras e Processamento", iron:"Ferro", ironPerServing:"por porção", ironPer100g:"por 100 g", calories:"Calorias", caloriesPerServing:"por porção", caloriesPer100g:"por 100 g", caloriesDayShare:"≈ {p}% de um dia de 2.000 calorias", caloriesWholePackage:"Embalagem inteira", caloriesServings:"{n} porções",
    ironDV:"{p}% do valor diário", ironNone:"Ferro: não indicado para este produto", lvlLow:"BAIXO", lvlMed:"MÉDIO",
    lvlHigh:"ALTO", styleLbl:"Estilo",
    whoLbl:"Quem vai comer?", nobody:"Ninguém", familyBtn:"Família", familyTitle:"Família",
    familyDesc:"Até 3 pessoas, guardado apenas neste dispositivo. Escolha os alergénios que cada pessoa deve evitar e depois toque no nome dela no topo antes de verificar um alimento.", personLbl:"Pessoa", namePh:"Nome (ex.: Pai)", watchLbl:"Vigiar estes alergénios:",
    listenBtn:"Ouvir", shareBtn:"Partilhar", copied:"Copiado!", swapTitle:"Melhor escolha",
    forTxt:"Para {n}: contém {a}.", highSugar:"Muito açúcar", highAdd:"Muitos aditivos", highFat:"Muita gordura",
    flaggedN:"{n} ingredientes sinalizados.", swapSoda:"Água com gás ou água simples — o mesmo gás, sem o açúcar.", swapChips:"Pipocas simples feitas ao ar com uma pitada de sal.",
    swapSugarGeneric:"Procure o mesmo alimento sem açúcar adicionado — verifique no rótulo açúcar, xaropes e sumos.", swapAddGeneric:"Procure uma versão com uma lista curta de ingredientes que reconheça.", swapFatGeneric:"Procure uma versão sem óleos parcialmente hidrogenados nem óleo de palma.",
    pastedLbl:"Rótulo de alimento", tabHome:"Início", tabFood:"Comida", tabAllergy:"Alergia",
    prodPh:"Escreva o nome de um produto…", prodGo:"Verificar", prodNote:"A pesquisa por nome verifica os produtos iniciais incorporados. As leituras de código procuram em toda a base Open Food Facts.", prodMiss:"Ainda não está no conjunto de teste — cole os ingredientes dele abaixo.",
    lookupPh:"Procurar um ingrediente…", lookupBtn:"Procurar", ingListTitle:"Ingredientes deste rótulo — toque num", flaggedWord:"Sinalizado",
    allergenWord:"Alergénio principal", unknownWord:"Não está no dicionário inicial", allergenWhat:"Um dos 9 principais alergénios alimentares.",
    allergenReason:"As pessoas com alergia a {a} devem evitá-lo — tem de ser declarado nos rótulos dos alimentos.", unknownWhat:"Ainda não está no nosso dicionário inicial.", unknownReason:"Ainda não temos um cartão para este. Não haver uma preocupação registada não é uma garantia — verifique o rótulo oficial se tiver dúvidas.",
    acctTitle:"Conta", acctFreeNote:"Plano gratuito — 3 leituras grátis. Crie uma conta gratuita para começar um teste Premium de 7 dias.", createAcct:"Criar conta gratuita", signInBtn:"Entrar",
    signOutBtn:"Sair", upgradeBtn:"Melhorar plano", authCreateTitle:"Crie a sua conta gratuita", authSigninTitle:"Entrar",
    authDesc:"Uma conta gratuita começa um teste Premium de 7 dias. A sua palavra-passe é guardada apenas como um código embaralhado — nunca em texto simples.", acctFirstNote:"Crie primeiro a sua conta gratuita — o seu plano fica ligado a ela no momento em que paga.", supportLine:"Perguntas ou um problema com a sua assinatura? Envie-nos um e-mail: scanthisitem@gmail.com", emailPh:"Endereço de e-mail", passPh:"Palavra-passe (8+ caracteres)", authGoCreate:"Criar conta",
    authGoSignin:"Entrar", authToSignin:"Já tem uma conta? Entre", authToCreate:"Novo aqui? Crie uma conta gratuita", planFree:"GRÁTIS",
    planTrial:"TESTE", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Restam-lhe {d} dia(s) de teste Premium",
    planUntil:"Plano ativo até {d}", premiumTitle:"Planos Scan This Item", premiumDesc:"O plano gratuito dá-lhe 3 leituras grátis. Os planos pagos removem o limite e acrescentam o histórico grande, favoritos ilimitados e pesquisa por nome em toda a biblioteca — e o plano Premium adiciona a leitura de cosméticos.", payOk:"Pagamento confirmado — o seu plano já está ativo. Obrigado!", payFail:"Ainda não conseguimos confirmar esse pagamento. Se pagou, ele será vinculado quando iniciar sessão — ou contacte-nos e resolvemos.", testBanner:"🧪 MODO DE TESTE — o pagamento é um espaço reservado enquanto os pagamentos são ligados. Nenhum pagamento real é feito.", limitHit:"Já usou as suas 3 leituras grátis — leia sem limites com um dos planos abaixo.", promoTitle:"Tem um código?", promoPh:"Escreva o seu código", promoBtn:"Usar código", promoOk:"Código aplicado — leituras ilimitadas até {d}. Boas leituras!", promoBad:"Esse código não funciona — verifique a ortografia e tente outra vez.", promoActive:"O seu código está ativo — leituras ilimitadas até {d}.", promoUsed:"Esse código já foi usado — cada código de presente funciona apenas uma vez.", followUs:"Siga-nos", updatesLink:"Novidades", catBeauty:"Cosméticos", catBeer:"Cerveja / Vinho", cosmeticsTitle:"Cosméticos", beautyScore:"Pontuação de beleza", beautyNoScore:"Sem pontuação", beautyDisclaimer:"Isto é informação sobre ingredientes, não aconselhamento médico.", cosmeticsIng:"Ingredientes (INCI)", cosmeticsLocked:"A leitura de cosméticos vem com o plano Premium ($20/ano).", cosmeticsNotFound:"Esse código ainda não está na base de dados gratuita Open Beauty Facts.", cosmeticsCoverage:"A pesquisa de cosméticos cobre um conjunto limitado de produtos, provenientes da base de dados Open Beauty Facts e de registos que verificamos a partir do rótulo físico. Adicionamos novos de forma constante — muitos produtos ainda não estão listados.", premiumCosmeticsNote:"O Premium adiciona a pesquisa de cosméticos para um conjunto limitado de produtos. Verificamos cada registo de cosméticos a partir do rótulo físico e adicionamos novos de forma constante — muitos produtos ainda não estão listados. A cobertura de alimentos é a base de dados completa.", refTitle:"Indique e ganhe", refCount:"{x} de 10 — mais {n} amigos e o seu ano grátis é desbloqueado", refOne:"{x} de 10 — mais 1 amigo e o seu ano grátis é desbloqueado", refDone:"Conseguiu — o seu ano grátis está desbloqueado!", refUntil:"Leituras ilimitadas até {d}", refYourLink:"O seu link", refCopyLink:"Copiar link", refShareInvite:"Partilhe o seu link", refQrNote:"Ou deixe um amigo ler o seu código", refInviteText:"Estou a usar o Scan This Item — leia qualquer código de barras e veja o que a sua comida contém. Experimente grátis com o meu link: {link}", refShareScore:"Partilhar este resultado", refScoreText:"Li {name} — {score}/100 no Scan This Item {link}", testBanner:"🧪 MODO DE TESTE — o pagamento é um espaço reservado enquanto os pagamentos são ligados. Nenhum pagamento real é feito.", limitHit:"Já usou as suas 3 leituras grátis — leia sem limites com um dos planos abaixo.", promoTitle:"Tem um código?", promoPh:"Escreva o seu código", promoBtn:"Usar código", promoOk:"Código aplicado — leituras ilimitadas até {d}. Boas leituras!", promoBad:"Esse código não funciona — verifique a ortografia e tente outra vez.", promoActive:"O seu código está ativo — leituras ilimitadas até {d}.",
    stdF1:"Pesquisa por nome em toda a biblioteca", stdF2:"Histórico até 300 leituras", stdF3:"★ favoritos ilimitados", stdF4:"Precisa de internet",
    offF1:"Tudo o que está no Standard", offF2:"Leitura de cosméticos — beleza e cuidados pessoais", offF3:"Listas completas de ingredientes de cosméticos", offF4:"Da base de dados Open Beauty Facts", offF5:"Find My Beer & Wine — a busca de cervejas e vinhos",
    getStandard:"Obter Standard", getStandard6:"Obter Standard — $6/6 meses", getStandard12:"Obter Standard — $10/ano", getPremium:"Obter Premium — $20/ano", upgradePremium:"Melhorar para Premium — $20/ano", currentPlanBtn:"Plano atual",
    rcptTitle:"Leitor de recibos — extra", rcptBtn:"Em breve", rcptScanTitle:"Ler o meu recibo",
    rcptBadge:"NOVO — EM TESTES", rcptScanDesc:"Tire uma foto do seu recibo de compras e o Scan This Item procura cada item de uma vez, mostrando os dados do rótulo de cada um. A foto é lida no seu telefone; nunca é enviada nem guardada.", rcptScanBtn:"Ler o meu recibo", rcptCamBtn:"Tirar uma foto", rcptGalBtn:"Escolher das minhas fotos", rcptReading:"A ler o seu recibo…",
    rcptChecking:"A verificar {n} itens…", rcptNoItems:"Não foi possível ler nenhum item dessa foto. Experimente uma foto mais plana, com boa luz e o recibo a encher o enquadramento. A sua leitura de demonstração gratuita não foi usada.", rcptSummary:"{n} itens verificados · {k} precisam de atenção", rcptNotMatched:"{u} sem correspondência",
    rcptUnmatched:"Sem correspondência — verifique este você mesmo", rcptRollup:"Para {n} — {a}: {list}", rcptMatchedAs:"Corresponde a: {n}", rcptHistName:"Recibo — {n} itens",
    rcptDemoNote:"Tem 1 leitura de recibo de demonstração gratuita — toque no botão e escolha uma foto do recibo.", rcptDemoUsed:"A sua leitura de recibo de demonstração gratuita já foi usada.", rcptGateAddon:"As leituras de recibos são o extra de +$5/ano para membros Standard e Premium. Chega com o lançamento completo dos recibos — ainda não pode ser comprado.", rcptErr:"Algo correu mal ao ler essa foto. Tente outra vez.",
    checkoutStd:"Standard — $6 por 6 meses ou $10 por um ano (modo de teste)", checkoutPrm:"Premium — $20 por 12 meses (modo de teste)", checkoutUpg:"Melhorar para Premium — $20 por 12 meses (modo de teste). No modo de teste a mudança é instantânea e começa um ano novo.", payTestBtn:"Pagar — MODO DE TESTE",
    ccNote:"Pagamento de teste apenas — este cartão é o cartão de teste público da Stripe. Nada é cobrado.", packTitle:"Pacote offline", packDesc:"Toda a biblioteca Scan This Item, guardada neste dispositivo. Depois de descarregado, as verificações de códigos funcionam sem internet nenhuma.", packBtn:"Descarregar pacote offline",
    packHave:"Pacote offline neste dispositivo: {n} produtos · atualizado em {d}", packNone:"Ainda não há pacote offline neste dispositivo.", packLocked:"O pacote offline vem com o plano Premium ($20/ano).", packFail:"A descarga falhou — verifique a sua ligação e tente outra vez.",
    histCapFree:"O plano gratuito guarda as suas últimas 25 leituras e 5 ★ favoritos.", histCapPremium:"Premium: histórico até 300 leituras, ★ favoritos ilimitados.", favCap:"O plano gratuito guarda 5 ★ favoritos — o Premium torna-os ilimitados.", prodMissPremium:"A pesquisa por nome em toda a biblioteca é uma função Premium — ler códigos continua gratuito. Crie uma conta gratuita para experimentar o Premium por 7 dias.",
    libSearching:"A pesquisar na biblioteca…", libNone:"Nada na biblioteca corresponde ainda a esse nome — experimente o código de barras.", offOfflineMiss:"Está offline e esse código não está no seu pacote offline. Será verificado ao vivo quando voltar a estar online." },
  it: { backToSignin:"Torna all'accesso", confirmPwLbl:"Conferma la nuova password", errInvalidEmail:"Quell'indirizzo e-mail non sembra corretto.", errOrigin:"Questa richiesta è stata bloccata. Apri direttamente scanthisitem.com e riprova.", errRateLimited:"Troppi tentativi — aspetta qualche minuto e riprova.", errServer:"Qualcosa è andato storto da parte nostra — riprova tra poco.", forgotPw:"Password dimenticata?", newPwLbl:"Nuova password", pwHint:"Le password devono avere almeno 8 caratteri.", resetGo:"Salva la nuova password", resetInvalid:"Questo link di reimpostazione non è valido o è scaduto. Richiedine uno nuovo dalla pagina di accesso.", resetManual:"L'invio di e-mail non è ancora configurato, quindi non è stato inviato alcun link. Scrivi a scanthisitem@gmail.com e reimposteremo la tua password a mano.", resetMismatch:"Le due password non coincidono.", resetPrompt:"Inserisci l'e-mail del tuo account e ti invieremo un link per reimpostare la password.", resetSend:"Inviami il link via e-mail", resetSent:"Se quell'e-mail ha un account, un link di reimpostazione è in arrivo. Se entro pochi minuti non arriva nessuna e-mail, controlla lo spam o scrivi a scanthisitem@gmail.com per una reimpostazione manuale.", resetSuccess:"La tua password è stata modificata. Accedi con la nuova password.", resetTitle:"Reimposta la password", basisNote:"In base ai dati dell'etichetta di questo prodotto — ingredienti e allergeni dichiarati.", sourceLbl:"Fonte", saferEnd:"Meno segnalazioni", riskEnd:"Più segnalazioni", noAllergens:"Nessun allergene è dichiarato nei dati dell'etichetta di questo prodotto.", stillDesc:"Oltre la data — quanto dura ancora?", swapCandy:"Frutta fresca — una mela, una banana o una manciata di frutti di bosco.", swapChoc:"Frutti di bosco freschi o fette di mela con un pizzico di cannella.", okWord:"Non segnalato", okReason:"Niente nella nostra lista di segnalazioni corrisponde a questo ingrediente.", howLink:"Come controlliamo", whatsLink:"Cosa c'è nel tuo cibo?", title:"Scan This Item", moreWays:"Altri modi per controllare", subsBtn:"Abbonamento", headline:"Food Label Scanner", subtitle:"Scan This Item scansiona il codice a barre e risponde con parole semplici.", language:"Lingua",
    histTitle:"Cronologia scansioni", histNote:"Salvata solo su questo dispositivo. Tocca ★ per tenere un preferito — tocca un elemento per ricontrollarlo.", histEmpty:"Ancora nessuna scansione. Scansiona un codice a barre e apparirà qui.", histClear:"Cancella cronologia (mantiene i ★ preferiti)",
    foodTitle:"Analizzatore di Alimenti", foodDesc:"Cosa c'è davvero in questa etichetta?", dairyNote:"Stai controllando latticini o allergeni nel tuo cibo?", foodPh:"Incolla l'elenco degli ingredienti di qualsiasi etichetta…",
    sampleCandy:"Prova: Caramelle", sampleSoda:"Prova: Bibita gassata", sampleYogurt:"Prova: Yogurt bianco", analyze:"Analizza",
    clean:"PULITO", some:"ALCUNE SEGNALAZIONI", many:"MOLTE SEGNALAZIONI", flagsTitle:"Ingredienti segnalati",
    allergensTitle:"Allergeni trovati", sugarsLine:"Nomi di zuccheri aggiunti trovati", noFlags:"In questa etichetta non è stato trovato nulla della nostra lista di segnalazioni.", allergensIncomplete:"Non fornito in questo record del database", foodFooter:"Elenco iniziale per i test — non è un consiglio medico.", regionLbl:"Seleziona la tua regione", regionUS:"Stati Uniti",
    regionCA:"Canada", regionAU:"Australia", regionUK:"Regno Unito", regionFR:"Francia",
    regionDE:"Germania", regionES:"Spagna", regionWorld:"Mondo (ovunque altro)", scanBtn:"SCANSIONA CODICE A BARRE",
    recallsBtn:"Richiami", recallsDesc:"Avvisi di richiamo alimentare.", stillBtn:"Ancora buono?",
    allergiesBtn:"Allergie", scanNote:"Scansiona un codice a barre, digita il nome di un prodotto o incolla gli ingredienti. I codici scansionati vengono cercati in tempo reale nel database gratuito Open Food Facts.",
    scanTitle:"Scansiona un codice a barre", scanClose:"Chiudi", barcodePh:"Digita i numeri del codice…", barcodeGo:"Cerca",
    camOff:"La scansione con la fotocamera non è disponibile qui — digita i numeri del codice.", lookingUp:"Ricerca in corso…", offName:"Prodotto scansionato", offNoIng:"Per questo prodotto non c'è ancora un elenco di ingredienti nel database — incolla invece gli ingredienti dell'etichetta.",
    offNotFound:"Quel codice non è ancora nel database — stiamo ancora aggiungendo alimenti e cosmetici. Incolla gli ingredienti dell'etichetta per ottenere un punteggio, o prova il nome del prodotto.", nfPaste:"Incolla gli ingredienti", nfName:"Cerca per nome del prodotto", srcLabel:"Fonte:", offNotFoundStore:"Sembra un codice stampato dal negozio (banco fresco / gastronomia) — quelli non sono in nessun database di prodotti. Controlla l'etichetta stampata, o incolla i suoi ingredienti.", nutriScore:"Punteggio nutrizionale", nutriScoreComputed:"Punteggio nutrizionale (metodo Nutri-Score)", catAdd:"Additivi e Sostanze Chimiche", catSugar:"Zuccheri Aggiunti",
    catFat:"Grassi e Lavorazione", iron:"Ferro", ironPerServing:"per porzione", ironPer100g:"per 100 g", calories:"Calorie", caloriesPerServing:"per porzione", caloriesPer100g:"per 100 g", caloriesDayShare:"≈ {p}% di una giornata da 2.000 calorie", caloriesWholePackage:"Confezione intera", caloriesServings:"{n} porzioni",
    ironDV:"{p}% del valore giornaliero", ironNone:"Ferro: non indicato per questo prodotto", lvlLow:"BASSO", lvlMed:"MEDIO",
    lvlHigh:"ALTO", styleLbl:"Stile",
    whoLbl:"Chi mangia?", nobody:"Nessuno", familyBtn:"Famiglia", familyTitle:"Famiglia",
    familyDesc:"Fino a 3 persone, salvate solo su questo dispositivo. Scegli gli allergeni che ogni persona deve evitare, poi tocca il suo nome in alto prima di controllare un alimento.", personLbl:"Persona", namePh:"Nome (es. Papà)", watchLbl:"Tieni d'occhio questi allergeni:",
    listenBtn:"Ascolta", shareBtn:"Condividi", copied:"Copiato!", swapTitle:"Scelta migliore",
    forTxt:"Per {n}: contiene {a}.", highSugar:"Molto zucchero", highAdd:"Molti additivi", highFat:"Molti grassi",
    flaggedN:"{n} ingredienti segnalati.", swapSoda:"Acqua frizzante o acqua naturale — le stesse bollicine, senza lo zucchero.", swapChips:"Popcorn semplici fatti in casa con un pizzico di sale.",
    swapSugarGeneric:"Cerca lo stesso alimento senza zuccheri aggiunti — controlla in etichetta zucchero, sciroppi e succhi.", swapAddGeneric:"Cerca una versione con un elenco corto di ingredienti che riconosci.", swapFatGeneric:"Cerca una versione senza oli parzialmente idrogenati né olio di palma.",
    pastedLbl:"Etichetta alimentare", tabHome:"Home", tabFood:"Cibo", tabAllergy:"Allergia",
    prodPh:"Digita il nome di un prodotto…", prodGo:"Controlla", prodNote:"La ricerca per nome controlla i prodotti iniziali incorporati. Le scansioni dei codici cercano in tutto il database Open Food Facts.", prodMiss:"Non è ancora nel set di test — incolla invece i suoi ingredienti qui sotto.",
    lookupPh:"Cerca un ingrediente…", lookupBtn:"Cerca", ingListTitle:"Ingredienti in questa etichetta — toccane uno", flaggedWord:"Segnalato",
    allergenWord:"Allergene principale", unknownWord:"Non nel dizionario iniziale", allergenWhat:"Uno dei 9 principali allergeni alimentari.",
    allergenReason:"Le persone allergiche a {a} devono evitarlo — deve essere dichiarato sulle etichette alimentari.", unknownWhat:"Non è ancora nel nostro dizionario iniziale.", unknownReason:"Non abbiamo ancora una scheda per questo. Nessuna preoccupazione registrata non è una garanzia — controlla l'etichetta ufficiale se hai dubbi.",
    acctTitle:"Account", acctFreeNote:"Piano gratuito — 3 scansioni gratuite. Crea un account gratuito per iniziare una prova Premium di 7 giorni.", createAcct:"Crea account gratuito", signInBtn:"Accedi",
    signOutBtn:"Esci", upgradeBtn:"Passa a un piano superiore", authCreateTitle:"Crea il tuo account gratuito", authSigninTitle:"Accedi",
    authDesc:"Un account gratuito inizia una prova Premium di 7 giorni. La tua password è salvata solo come codice cifrato — mai in chiaro.", acctFirstNote:"Crea prima il tuo account gratuito — il tuo piano si collega a esso nel momento in cui paghi.", supportLine:"Domande o un problema con il tuo abbonamento? Scrivici: scanthisitem@gmail.com", emailPh:"Indirizzo e-mail", passPh:"Password (8+ caratteri)", authGoCreate:"Crea account",
    authGoSignin:"Accedi", authToSignin:"Hai già un account? Accedi", authToCreate:"Nuovo qui? Crea un account gratuito", planFree:"GRATUITO",
    planTrial:"PROVA", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Ti restano {d} giorno/i di prova Premium",
    planUntil:"Piano attivo fino al {d}", premiumTitle:"Piani Scan This Item", premiumDesc:"Il piano gratuito ti dà 3 scansioni gratuite. I piani a pagamento tolgono il limite e aggiungono la cronologia grande, i preferiti illimitati e la ricerca per nome in tutta la libreria — e il piano Premium aggiunge la scansione dei cosmetici.", payOk:"Pagamento confermato — il tuo piano è ora attivo. Grazie!", payFail:"Non siamo ancora riusciti a confermare quel pagamento. Se hai pagato, si collegherà quando accedi — oppure contattaci e lo sistemiamo.", testBanner:"🧪 MODALITÀ TEST — il pagamento è un segnaposto mentre i pagamenti vengono collegati. Non viene addebitato nessun pagamento reale.", limitHit:"Hai usato le tue 3 scansioni gratuite — scansiona senza limiti con uno dei piani qui sotto.", promoTitle:"Hai un codice?", promoPh:"Inserisci il tuo codice", promoBtn:"Usa il codice", promoOk:"Codice applicato — scansioni illimitate fino al {d}. Buona scansione!", promoBad:"Quel codice non funziona — controlla come è scritto e riprova.", promoActive:"Il tuo codice è attivo — scansioni illimitate fino al {d}.", promoUsed:"Questo codice è già stato utilizzato — ogni codice regalo funziona una sola volta.", followUs:"Seguici", updatesLink:"Novità", catBeauty:"Cosmetici", catBeer:"Birra / Vino", cosmeticsTitle:"Cosmetici", beautyScore:"Punteggio di bellezza", beautyNoScore:"Nessun punteggio", beautyDisclaimer:"Queste sono informazioni sugli ingredienti, non un consiglio medico.", cosmeticsIng:"Ingredienti (INCI)", cosmeticsLocked:"La scansione dei cosmetici è inclusa nel piano Premium ($20/anno).", cosmeticsNotFound:"Quel codice non è ancora nel database gratuito Open Beauty Facts.", cosmeticsCoverage:"La ricerca di cosmetici copre un insieme limitato di prodotti, provenienti dal database Open Beauty Facts e da schede che verifichiamo dall'etichetta fisica. Ne aggiungiamo costantemente di nuove — molti prodotti non sono ancora elencati.", premiumCosmeticsNote:"Premium aggiunge la ricerca di cosmetici per un insieme limitato di prodotti. Verifichiamo ogni scheda cosmetica dall'etichetta fisica e ne aggiungiamo costantemente di nuove — molti prodotti non sono ancora elencati. La copertura alimentare è il database completo.", refTitle:"Invita e guadagna", refCount:"{x} di 10 — altri {n} amici e il tuo anno gratuito si sblocca", refOne:"{x} di 10 — ancora 1 amico e il tuo anno gratuito si sblocca", refDone:"Fatto — il tuo anno gratuito è sbloccato!", refUntil:"Scansioni illimitate fino al {d}", refYourLink:"Il tuo link", refCopyLink:"Copia link", refShareInvite:"Condividi il tuo link", refQrNote:"Oppure fai scansionare il tuo codice a un amico", refInviteText:"Uso Scan This Item — scansiona qualsiasi codice a barre e scopri cosa c'è nel tuo cibo. Provalo gratis con il mio link: {link}", refShareScore:"Condividi questo risultato", refScoreText:"Ho scansionato {name} — {score}/100 su Scan This Item {link}", testBanner:"🧪 MODALITÀ TEST — il pagamento è un segnaposto mentre i pagamenti vengono collegati. Non viene addebitato nessun pagamento reale.", limitHit:"Hai usato le tue 3 scansioni gratuite — scansiona senza limiti con uno dei piani qui sotto.", promoTitle:"Hai un codice?", promoPh:"Inserisci il tuo codice", promoBtn:"Usa il codice", promoOk:"Codice applicato — scansioni illimitate fino al {d}. Buona scansione!", promoBad:"Quel codice non funziona — controlla come è scritto e riprova.", promoActive:"Il tuo codice è attivo — scansioni illimitate fino al {d}.",
    stdF1:"Ricerca per nome in tutta la libreria", stdF2:"Cronologia fino a 300 scansioni", stdF3:"★ preferiti illimitati", stdF4:"Richiede internet",
    offF1:"Tutto quello che c'è in Standard", offF2:"Scansione cosmetici — bellezza e cura personale", offF3:"Elenchi completi degli ingredienti dei cosmetici", offF4:"Dal database Open Beauty Facts", offF5:"Find My Beer & Wine — la ricerca di birre e vini",
    getStandard:"Ottieni Standard", getStandard6:"Ottieni Standard — $6/6 mesi", getStandard12:"Ottieni Standard — $10/anno", getPremium:"Ottieni Premium — $20/anno", upgradePremium:"Passa a Premium — $20/anno", currentPlanBtn:"Piano attuale",
    rcptTitle:"Scanner di scontrini — extra", rcptBtn:"In arrivo", rcptScanTitle:"Scansiona il mio scontrino",
    rcptBadge:"NUOVO — IN TEST", rcptScanDesc:"Fai una foto del tuo scontrino della spesa e Scan This Item cerca ogni articolo in una volta, mostrando i dati dell'etichetta di ciascuno. La foto viene letta sul tuo telefono; non viene mai caricata né salvata.", rcptScanBtn:"Scansiona il mio scontrino", rcptCamBtn:"Scatta una foto", rcptGalBtn:"Scegli dalle mie foto", rcptReading:"Lettura dello scontrino…",
    rcptChecking:"Controllo di {n} articoli…", rcptNoItems:"Non è stato possibile leggere articoli da quella foto. Prova una foto più piatta, con buona luce e lo scontrino che riempie l'inquadratura. La tua scansione di prova gratuita non è stata usata.", rcptSummary:"{n} articoli controllati · {k} da guardare", rcptNotMatched:"{u} senza corrispondenza",
    rcptUnmatched:"Nessuna corrispondenza — controlla questo da solo", rcptRollup:"Per {n} — {a}: {list}", rcptMatchedAs:"Corrisponde a: {n}", rcptHistName:"Scontrino — {n} articoli",
    rcptDemoNote:"Hai 1 scansione di scontrino di prova gratuita — tocca il pulsante e scegli una foto dello scontrino.", rcptDemoUsed:"La tua scansione di scontrino di prova gratuita è stata usata.", rcptGateAddon:"Le scansioni di scontrini sono l'extra da +$5/anno per i membri Standard e Premium. Arriva con il lancio completo degli scontrini — non ancora acquistabile.", rcptErr:"Qualcosa è andato storto leggendo quella foto. Riprova.",
    checkoutStd:"Standard — $6 per 6 mesi o $10 per un anno (modalità test)", checkoutPrm:"Premium — $20 per 12 mesi (modalità test)", checkoutUpg:"Passa a Premium — $20 per 12 mesi (modalità test). In modalità test il cambio è immediato e fa partire un anno nuovo.", payTestBtn:"Paga — MODALITÀ TEST",
    ccNote:"Pagamento di test soltanto — questa carta è la carta di test pubblica di Stripe. Non viene addebitato nulla.", packTitle:"Pacchetto offline", packDesc:"Tutta la libreria Scan This Item, salvata su questo dispositivo. Una volta scaricata, i controlli dei codici funzionano senza internet.", packBtn:"Scarica pacchetto offline",
    packHave:"Pacchetto offline su questo dispositivo: {n} prodotti · aggiornato il {d}", packNone:"Ancora nessun pacchetto offline su questo dispositivo.", packLocked:"Il pacchetto offline è incluso nel piano Premium ($20/anno).", packFail:"Scaricamento fallito — controlla la connessione e riprova.",
    histCapFree:"Il piano gratuito mantiene le tue ultime 25 scansioni e 5 ★ preferiti.", histCapPremium:"Premium: cronologia fino a 300 scansioni, ★ preferiti illimitati.", favCap:"Il piano gratuito mantiene 5 ★ preferiti — Premium li rende illimitati.", prodMissPremium:"La ricerca per nome in tutta la libreria è una funzione Premium — scansionare i codici resta gratuito. Crea un account gratuito per provare Premium per 7 giorni.",
    libSearching:"Ricerca nella libreria…", libNone:"Niente nella libreria corrisponde ancora a quel nome — prova invece il codice a barre.", offOfflineMiss:"Sei offline e quel codice non è nel tuo pacchetto offline. Verrà controllato in tempo reale quando tornerai online." },
  nl: { backToSignin:"Terug naar inloggen", confirmPwLbl:"Bevestig het nieuwe wachtwoord", errInvalidEmail:"Dat e-mailadres ziet er niet goed uit.", errOrigin:"Dit verzoek is geblokkeerd. Open scanthisitem.com rechtstreeks en probeer het opnieuw.", errRateLimited:"Te veel pogingen — wacht enkele minuten en probeer het opnieuw.", errServer:"Er ging iets mis aan onze kant — probeer het zo opnieuw.", forgotPw:"Wachtwoord vergeten?", newPwLbl:"Nieuw wachtwoord", pwHint:"Wachtwoorden moeten minstens 8 tekens lang zijn.", resetGo:"Nieuw wachtwoord opslaan", resetInvalid:"Deze herstellink is ongeldig of verlopen. Vraag een nieuwe aan via de inlogpagina.", resetManual:"Het versturen van e-mail is nog niet ingesteld, dus er is geen link verzonden. Schrijf naar scanthisitem@gmail.com en we stellen uw wachtwoord handmatig opnieuw in.", resetMismatch:"De twee wachtwoorden komen niet overeen.", resetPrompt:"Voer het e-mailadres van uw account in en we sturen u een link om uw wachtwoord opnieuw in te stellen.", resetSend:"Stuur mij de link per e-mail", resetSent:"Als dat e-mailadres een account heeft, is er een herstellink onderweg. Als er binnen enkele minuten geen e-mail aankomt, controleer dan uw spam of schrijf naar scanthisitem@gmail.com voor een handmatige reset.", resetSuccess:"Uw wachtwoord is gewijzigd. Log in met uw nieuwe wachtwoord.", resetTitle:"Stel uw wachtwoord opnieuw in", basisNote:"Gebaseerd op de etiketgegevens van dit product — ingrediënten en vermelde allergenen.", sourceLbl:"Bron", saferEnd:"Minder markeringen", riskEnd:"Meer markeringen", noAllergens:"Er worden geen allergenen vermeld in de etiketgegevens van dit product.", stillDesc:"Over de datum — hoe lang blijft het goed?", swapCandy:"Vers fruit — een appel, een banaan of een handvol bessen.", swapChoc:"Verse bessen of appelschijfjes met een snufje kaneel.", okWord:"Niet gemarkeerd", okReason:"Niets op onze markeringslijst komt overeen met dit ingrediënt.", howLink:"Hoe wij controleren", whatsLink:"Wat zit er in uw eten?", title:"Scan This Item", moreWays:"Meer manieren om te controleren", subsBtn:"Abonnement", headline:"Food Label Scanner", subtitle:"Scan This Item scant de barcode en antwoordt in gewone woorden.", language:"Taal",
    histTitle:"Scangeschiedenis", histNote:"Alleen op dit apparaat bewaard. Tik op ★ om een favoriet te houden — tik op een item om het opnieuw te controleren.", histEmpty:"Nog geen scans. Scan een barcode en hij verschijnt hier.", histClear:"Geschiedenis wissen (★ favorieten blijven)",
    foodTitle:"Voedselanalyse", foodDesc:"Wat staat er echt op dit etiket?", dairyNote:"Controleer je je eigen eten op zuivel of allergenen?", foodPh:"Plak de ingrediëntenlijst van een etiket…",
    sampleCandy:"Probeer: Snoep", sampleSoda:"Probeer: Frisdrank", sampleYogurt:"Probeer: Naturelyoghurt", analyze:"Analyseren",
    clean:"SCHOON", some:"ENKELE VLAGGEN", many:"VEEL VLAGGEN", flagsTitle:"Gemarkeerde ingrediënten",
    allergensTitle:"Gevonden allergenen", sugarsLine:"Gevonden namen van toegevoegde suiker", noFlags:"Er is niets van onze vlaggenlijst gevonden op dit etiket.", allergensIncomplete:"Niet vermeld in dit record van de database", foodFooter:"Startlijst om te testen — geen medisch advies.", regionLbl:"Kies je regio", regionUS:"Verenigde Staten",
    regionCA:"Canada", regionAU:"Australië", regionUK:"Verenigd Koninkrijk", regionFR:"Frankrijk",
    regionDE:"Duitsland", regionES:"Spanje", regionWorld:"Wereld (overal anders)", scanBtn:"BARCODE SCANNEN",
    recallsBtn:"Terugroepacties", recallsDesc:"Waarschuwingen voor voedselterugroepacties.", stillBtn:"Nog goed?",
    allergiesBtn:"Allergieën", scanNote:"Scan een barcode, typ een productnaam of plak ingrediënten. Gescande barcodes worden live opgezocht in de gratis Open Food Facts-database.",
    scanTitle:"Een barcode scannen", scanClose:"Sluiten", barcodePh:"Typ de barcodenummer…", barcodeGo:"Opzoeken",
    camOff:"Scannen met de camera is hier niet beschikbaar — typ in plaats daarvan de barcodenummer.", lookingUp:"Opzoeken…", offName:"Gescand product", offNoIng:"Voor dit product staat er nog geen ingrediëntenlijst in de database — plak in plaats daarvan de ingrediënten van het etiket.",
    offNotFound:"Die barcode staat nog niet in de database — we voegen nog steeds voeding en cosmetica toe. Plak de ingrediënten van het etiket om een score te krijgen, of probeer de productnaam.", nfPaste:"Plak de ingrediënten", nfName:"Zoek op productnaam", srcLabel:"Bron:", offNotFoundStore:"Dat lijkt op een door de winkel gedrukte barcode (versbalie / delicatessen) — die staan in geen enkele productdatabase. Controleer het gedrukte etiket, of plak de ingrediënten ervan.", nutriScore:"Voedingsscore", nutriScoreComputed:"Voedingsscore (Nutri-Score-methode)", catAdd:"Toevoegingen & Chemicaliën", catSugar:"Toegevoegde Suikers",
    catFat:"Vetten & Bewerking", iron:"IJzer", ironPerServing:"per portie", ironPer100g:"per 100 g", calories:"Calorieën", caloriesPerServing:"per portie", caloriesPer100g:"per 100 g", caloriesDayShare:"≈ {p}% van een dag van 2.000 calorieën", caloriesWholePackage:"Hele verpakking", caloriesServings:"{n} porties",
    ironDV:"{p}% van de dagelijkse waarde", ironNone:"IJzer: niet vermeld voor dit product", lvlLow:"LAAG", lvlMed:"MIDDEL",
    lvlHigh:"HOOG", styleLbl:"Stijl",
    whoLbl:"Wie eet er?", nobody:"Niemand", familyBtn:"Gezin", familyTitle:"Gezin",
    familyDesc:"Tot 3 personen, alleen op dit apparaat bewaard. Kies de allergenen die elke persoon moet vermijden en tik dan bovenaan op hun naam voordat je een voedsel controleert.", personLbl:"Persoon", namePh:"Naam (bijv. Papa)", watchLbl:"Let op deze allergenen:",
    listenBtn:"Luisteren", shareBtn:"Delen", copied:"Gekopieerd!", swapTitle:"Betere keuze",
    forTxt:"Voor {n}: bevat {a}.", highSugar:"Veel suiker", highAdd:"Veel toevoegingen", highFat:"Veel vet",
    flaggedN:"{n} ingrediënten gemarkeerd.", swapSoda:"Bruiswater of gewoon water — dezelfde prik, zonder de suiker.", swapChips:"Gewone luchtgepopte popcorn met een snufje zout.",
    swapSugarGeneric:"Zoek hetzelfde voedsel zonder toegevoegde suiker — controleer het etiket op suiker, siropen en sappen.", swapAddGeneric:"Zoek een versie met een korte ingrediëntenlijst die je herkent.", swapFatGeneric:"Zoek een versie zonder gedeeltelijk gehydrogeneerde oliën of palmolie.",
    pastedLbl:"Voedseletiket", tabHome:"Home", tabFood:"Eten", tabAllergy:"Allergie",
    prodPh:"Typ een productnaam…", prodGo:"Controleren", prodNote:"Zoeken op naam controleert de ingebouwde startproducten. Barcodescans doorzoeken de hele Open Food Facts-database.", prodMiss:"Nog niet in de testset — plak in plaats daarvan hieronder de ingrediënten.",
    lookupPh:"Een ingrediënt opzoeken…", lookupBtn:"Opzoeken", ingListTitle:"Ingrediënten op dit etiket — tik er een aan", flaggedWord:"Gemarkeerd",
    allergenWord:"Belangrijk allergeen", unknownWord:"Niet in het startwoordenboek", allergenWhat:"Een van de 9 grote voedselallergenen.",
    allergenReason:"Mensen met een allergie voor {a} moeten het vermijden — het moet op voedseletiketten worden vermeld.", unknownWhat:"Nog niet in ons startwoordenboek.", unknownReason:"We hebben hier nog geen kaart voor. Geen geregistreerde zorg is geen garantie — controleer bij twijfel het officiële etiket.",
    acctTitle:"Account", acctFreeNote:"Gratis plan — 3 gratis scans. Maak een gratis account aan om een Premium-proefperiode van 7 dagen te starten.", createAcct:"Gratis account aanmaken", signInBtn:"Inloggen",
    signOutBtn:"Uitloggen", upgradeBtn:"Upgraden", authCreateTitle:"Maak je gratis account aan", authSigninTitle:"Inloggen",
    authDesc:"Een gratis account start een Premium-proefperiode van 7 dagen. Je wachtwoord wordt alleen als een versleutelde hash bewaard — nooit in gewone tekst.", acctFirstNote:"Maak eerst je gratis account aan — je abonnement wordt eraan gekoppeld zodra je betaalt.", supportLine:"Vragen of een probleem met je abonnement? Mail ons: scanthisitem@gmail.com", emailPh:"E-mailadres", passPh:"Wachtwoord (8+ tekens)", authGoCreate:"Account aanmaken",
    authGoSignin:"Inloggen", authToSignin:"Heb je al een account? Log in", authToCreate:"Nieuw hier? Maak een gratis account aan", planFree:"GRATIS",
    planTrial:"PROEF", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Je hebt nog {d} dag(en) Premium-proefperiode over",
    planUntil:"Plan actief tot {d}", premiumTitle:"Scan This Item-plannen", premiumDesc:"Het gratis plan geeft je 3 gratis scans. De betaalde plannen halen de limiet weg en voegen de grote geschiedenis, onbeperkte favorieten en zoeken op naam in de hele bibliotheek toe — en het Premium-plan voegt cosmetica scannen toe.", payOk:"Betaling bevestigd — je plan is nu actief. Bedankt!", payFail:"We konden die betaling nog niet bevestigen. Als je hebt betaald, wordt hij gekoppeld zodra je inlogt — of neem contact met ons op, dan regelen we het.", testBanner:"🧪 TESTMODUS — de kassa is een tijdelijke invulling terwijl de betalingen worden aangesloten. Er wordt geen echte betaling afgeschreven.", limitHit:"Je hebt je 3 gratis scans opgebruikt — scan onbeperkt met een van de plannen hieronder.", promoTitle:"Heb je een code?", promoPh:"Vul je code in", promoBtn:"Code gebruiken", promoOk:"Code toegepast — onbeperkt scannen tot {d}. Veel scanplezier!", promoBad:"Die code werkt niet — controleer de spelling en probeer het opnieuw.", promoActive:"Je code is actief — onbeperkt scannen tot {d}.", promoUsed:"Die code is al gebruikt — elke cadeaucode werkt maar één keer.", followUs:"Volg ons", updatesLink:"Nieuws", catBeauty:"Cosmetica", catBeer:"Bier / Wijn", cosmeticsTitle:"Cosmetica", beautyScore:"Beautyscore", beautyNoScore:"Geen score", beautyDisclaimer:"Dit is informatie over ingrediënten, geen medisch advies.", cosmeticsIng:"Ingrediënten (INCI)", cosmeticsLocked:"Cosmetica scannen zit in het Premium-plan ($20/jaar).", cosmeticsNotFound:"Die barcode staat nog niet in de gratis Open Beauty Facts-database.", cosmeticsCoverage:"Cosmetica-opzoeking dekt een beperkte set producten, afkomstig uit de Open Beauty Facts-database en uit gegevens die we controleren aan de hand van het fysieke etiket. We voegen er gestaag nieuwe toe — veel producten staan er nog niet in.", premiumCosmeticsNote:"Premium voegt cosmetica-opzoeking toe voor een beperkte set producten. We controleren elk cosmeticagegeven aan de hand van het fysieke etiket en voegen er gestaag nieuwe toe — veel producten staan er nog niet in. De voedseldekking is de volledige database.", refTitle:"Nodig uit & verdien", refCount:"{x} van 10 — nog {n} vrienden en je gratis jaar wordt ontgrendeld", refOne:"{x} van 10 — nog 1 vriend en je gratis jaar wordt ontgrendeld", refDone:"Gelukt — je gratis jaar is ontgrendeld!", refUntil:"Onbeperkt scannen tot {d}", refYourLink:"Je link", refCopyLink:"Link kopiëren", refShareInvite:"Deel je link", refQrNote:"Of laat een vriend je code scannen", refInviteText:"Ik gebruik Scan This Item — scan een willekeurige barcode en zie wat er in je eten zit. Probeer het gratis met mijn link: {link}", refShareScore:"Deel deze score", refScoreText:"Ik scande {name} — {score}/100 op Scan This Item {link}", testBanner:"🧪 TESTMODUS — de kassa is een tijdelijke invulling terwijl de betalingen worden aangesloten. Er wordt geen echte betaling afgeschreven.", limitHit:"Je hebt je 3 gratis scans opgebruikt — scan onbeperkt met een van de plannen hieronder.", promoTitle:"Heb je een code?", promoPh:"Vul je code in", promoBtn:"Code gebruiken", promoOk:"Code toegepast — onbeperkt scannen tot {d}. Veel scanplezier!", promoBad:"Die code werkt niet — controleer de spelling en probeer het opnieuw.", promoActive:"Je code is actief — onbeperkt scannen tot {d}.",
    stdF1:"Zoeken op naam in de hele bibliotheek", stdF2:"Geschiedenis tot 300 scans", stdF3:"Onbeperkte ★ favorieten", stdF4:"Heeft internet nodig",
    offF1:"Alles in Standard", offF2:"Cosmetica scannen — beauty & persoonlijke verzorging", offF3:"Volledige ingrediëntenlijsten voor cosmetica", offF4:"Uit de Open Beauty Facts-database", offF5:"Find My Beer & Wine — de bier- & wijnzoeker",
    getStandard:"Standard nemen", getStandard6:"Standard nemen — $6/6 maanden", getStandard12:"Standard nemen — $10/jaar", getPremium:"Premium nemen — $20/jaar", upgradePremium:"Upgraden naar Premium — $20/jaar", currentPlanBtn:"Huidig plan",
    rcptTitle:"Bonscanner — extra", rcptBtn:"Binnenkort", rcptScanTitle:"Mijn bon scannen",
    rcptBadge:"NIEUW — IN TEST", rcptScanDesc:"Maak een foto van je boodschappenbon en Scan This Item zoekt elk item erop in één keer op en toont de etiketgegevens van elk item. De foto wordt op je telefoon gelezen; hij wordt nooit geüpload of bewaard.", rcptScanBtn:"Mijn bon scannen", rcptCamBtn:"Maak een foto", rcptGalBtn:"Kies uit mijn foto's", rcptReading:"Je bon wordt gelezen…",
    rcptChecking:"{n} items worden gecontroleerd…", rcptNoItems:"Er konden geen items van die foto worden gelezen. Probeer een vlakkere foto met goed licht en de bon vullend in beeld. Je gratis demo-bonscan is niet gebruikt.", rcptSummary:"{n} items gecontroleerd · {k} hebben aandacht nodig", rcptNotMatched:"{u} zonder match",
    rcptUnmatched:"Geen match — controleer deze zelf", rcptRollup:"Voor {n} — {a}: {list}", rcptMatchedAs:"Match: {n}", rcptHistName:"Bon — {n} items",
    rcptDemoNote:"Je hebt 1 gratis demo-bonscan — tik op de knop en kies een foto van de bon.", rcptDemoUsed:"Je gratis demo-bonscan is gebruikt.", rcptGateAddon:"Bonscans zijn de extra van +$5/jaar voor Standard- en Premium-leden. Hij komt met de volledige bon-versie — nog niet te koop.", rcptErr:"Er ging iets mis bij het lezen van die foto. Probeer het opnieuw.",
    checkoutStd:"Standard — $6 voor 6 maanden of $10 voor een jaar (testmodus)", checkoutPrm:"Premium — $20 voor 12 maanden (testmodus)", checkoutUpg:"Upgrade naar Premium — $20 voor 12 maanden (testmodus). In testmodus is de overstap direct en begint een nieuw jaar.", payTestBtn:"Betalen — TESTMODUS",
    ccNote:"Alleen testkassa — deze kaart is de openbare testkaart van Stripe. Er wordt niets afgeschreven.", packTitle:"Offlinepakket", packDesc:"De hele Scan This Item-bibliotheek, bewaard op dit apparaat. Zodra het is gedownload, werken barcodecontroles helemaal zonder internet.", packBtn:"Offlinepakket downloaden",
    packHave:"Offlinepakket op dit apparaat: {n} producten · bijgewerkt op {d}", packNone:"Nog geen offlinepakket op dit apparaat.", packLocked:"Het offlinepakket zit in het Premium-plan ($20/jaar).", packFail:"Download mislukt — controleer je verbinding en probeer het opnieuw.",
    histCapFree:"Het gratis plan bewaart je laatste 25 scans en 5 ★ favorieten.", histCapPremium:"Premium: geschiedenis tot 300 scans, onbeperkte ★ favorieten.", favCap:"Het gratis plan bewaart 5 ★ favorieten — Premium maakt ze onbeperkt.", prodMissPremium:"Zoeken op naam in de hele bibliotheek is een Premium-functie — barcodes scannen blijft gratis. Maak een gratis account aan om Premium 7 dagen te proberen.",
    libSearching:"De bibliotheek wordt doorzocht…", libNone:"Nog niets in de bibliotheek past bij die naam — probeer in plaats daarvan de barcode.", offOfflineMiss:"Je bent offline en die barcode staat niet in je offlinepakket. Hij wordt live gecontroleerd zodra je weer online bent." },
  pl: { backToSignin:"Wróć do logowania", confirmPwLbl:"Potwierdź nowe hasło", errInvalidEmail:"Ten adres e-mail wygląda na nieprawidłowy.", errOrigin:"To żądanie zostało zablokowane. Otwórz bezpośrednio scanthisitem.com i spróbuj ponownie.", errRateLimited:"Za dużo prób — odczekaj kilka minut i spróbuj ponownie.", errServer:"Coś poszło nie tak po naszej stronie — spróbuj ponownie za chwilę.", forgotPw:"Nie pamiętasz hasła?", newPwLbl:"Nowe hasło", pwHint:"Hasła muszą mieć co najmniej 8 znaków.", resetGo:"Zapisz nowe hasło", resetInvalid:"Ten link do resetowania jest nieprawidłowy lub wygasł. Poproś o nowy na stronie logowania.", resetManual:"Wysyłka e-maili nie jest jeszcze skonfigurowana, więc żaden link nie został wysłany. Napisz na scanthisitem@gmail.com, a zresetujemy Twoje hasło ręcznie.", resetMismatch:"Oba hasła nie są zgodne.", resetPrompt:"Wpisz adres e-mail swojego konta, a wyślemy Ci link do zresetowania hasła.", resetSend:"Wyślij mi link e-mailem", resetSent:"Jeśli ten adres e-mail ma konto, link do resetowania jest już w drodze. Jeśli w ciągu kilku minut nie dotrze żaden e-mail, sprawdź spam lub napisz na scanthisitem@gmail.com, aby zresetować hasło ręcznie.", resetSuccess:"Twoje hasło zostało zmienione. Zaloguj się nowym hasłem.", resetTitle:"Zresetuj hasło", basisNote:"Na podstawie danych z etykiety tego produktu — składniki i deklarowane alergeny.", sourceLbl:"Źródło", saferEnd:"Mniej oznaczeń", riskEnd:"Więcej oznaczeń", noAllergens:"W danych z etykiety tego produktu nie zadeklarowano żadnych alergenów.", stillDesc:"Po terminie — jak długo jeszcze się nadaje?", swapCandy:"Świeże owoce — jabłko, banan lub garść jagód.", swapChoc:"Świeże jagody lub plasterki jabłka ze szczyptą cynamonu.", okWord:"Nie oznaczono", okReason:"Nic z naszej listy oznaczeń nie pasuje do tego składnika.", howLink:"Jak sprawdzamy", whatsLink:"Co jest w twoim jedzeniu?", title:"Scan This Item", moreWays:"Więcej sposobów sprawdzenia", subsBtn:"Subskrypcja", headline:"Food Label Scanner", subtitle:"Scan This Item skanuje kod kreskowy i odpowiada prostymi słowami.", language:"Język",
    histTitle:"Historia skanów", histNote:"Zapisane tylko na tym urządzeniu. Dotknij ★, aby zachować ulubiony — dotknij pozycji, aby sprawdzić ją ponownie.", histEmpty:"Brak skanów. Zeskanuj kod kreskowy, a pojawi się tutaj.", histClear:"Wyczyść historię (zachowuje ★ ulubione)",
    foodTitle:"Analizator Żywności", foodDesc:"Co naprawdę jest na tej etykiecie?", dairyNote:"Sprawdzasz nabiał lub alergeny we własnym jedzeniu?", foodPh:"Wklej listę składników z dowolnej etykiety…",
    sampleCandy:"Wypróbuj: Cukierki", sampleSoda:"Wypróbuj: Napój gazowany", sampleYogurt:"Wypróbuj: Jogurt naturalny", analyze:"Analizuj",
    clean:"CZYSTO", some:"KILKA OSTRZEŻEŃ", many:"DUŻO OSTRZEŻEŃ", flagsTitle:"Oznaczone składniki",
    allergensTitle:"Znalezione alergeny", sugarsLine:"Znalezione nazwy dodanego cukru", noFlags:"Na tej etykiecie nie znaleziono nic z naszej listy ostrzeżeń.", allergensIncomplete:"Brak w tym rekordzie bazy danych", foodFooter:"Lista startowa do testów — to nie jest porada medyczna.", regionLbl:"Wybierz swój region", regionUS:"Stany Zjednoczone",
    regionCA:"Kanada", regionAU:"Australia", regionUK:"Wielka Brytania", regionFR:"Francja",
    regionDE:"Niemcy", regionES:"Hiszpania", regionWorld:"Świat (wszędzie indziej)", scanBtn:"SKANUJ KOD KRESKOWY",
    recallsBtn:"Wycofania", recallsDesc:"Alerty o wycofaniu żywności.", stillBtn:"Nadal dobre?",
    allergiesBtn:"Alergie", scanNote:"Zeskanuj kod kreskowy, wpisz nazwę produktu lub wklej składniki. Zeskanowane kody są sprawdzane na żywo w darmowej bazie Open Food Facts.",
    scanTitle:"Skanuj kod kreskowy", scanClose:"Zamknij", barcodePh:"Wpisz numery kodu kreskowego…", barcodeGo:"Szukaj",
    camOff:"Skanowanie aparatem nie jest tu dostępne — wpisz numery kodu kreskowego.", lookingUp:"Szukanie…", offName:"Zeskanowany produkt", offNoIng:"W bazie nie ma jeszcze listy składników dla tego produktu — wklej składniki z etykiety.",
    offNotFound:"Tego kodu nie ma jeszcze w bazie — wciąż dodajemy żywność i kosmetyki. Wklej składniki z etykiety, aby uzyskać ocenę, lub spróbuj nazwy produktu.", nfPaste:"Wklej składniki", nfName:"Szukaj po nazwie produktu", srcLabel:"Źródło:", offNotFoundStore:"To wygląda na kod drukowany przez sklep (świeży blat / delikatesy) — takich nie ma w żadnej bazie produktów. Sprawdź wydrukowaną etykietę lub wklej z niej składniki.", nutriScore:"Ocena wartości odżywczej", nutriScoreComputed:"Ocena wartości odżywczej (metoda Nutri-Score)", catAdd:"Dodatki i Chemia", catSugar:"Dodane Cukry",
    catFat:"Tłuszcze i Przetworzenie", iron:"Żelazo", ironPerServing:"na porcję", ironPer100g:"na 100 g", calories:"Kalorie", caloriesPerServing:"na porcję", caloriesPer100g:"na 100 g", caloriesDayShare:"≈ {p}% dnia o wartości 2 000 kalorii", caloriesWholePackage:"Całe opakowanie", caloriesServings:"liczba porcji: {n}",
    ironDV:"{p}% dziennej wartości", ironNone:"Żelazo: nie podano dla tego produktu", lvlLow:"NISKIE", lvlMed:"ŚREDNIE",
    lvlHigh:"WYSOKIE", styleLbl:"Styl",
    whoLbl:"Kto je?", nobody:"Nikt", familyBtn:"Rodzina", familyTitle:"Rodzina",
    familyDesc:"Do 3 osób, zapisane tylko na tym urządzeniu. Wybierz alergeny, których każda osoba musi unikać, a potem dotknij jej imienia na górze przed sprawdzeniem jedzenia.", personLbl:"Osoba", namePh:"Imię (np. Tata)", watchLbl:"Uważaj na te alergeny:",
    listenBtn:"Słuchaj", shareBtn:"Udostępnij", copied:"Skopiowano!", swapTitle:"Lepszy wybór",
    forTxt:"Dla {n}: zawiera {a}.", highSugar:"Dużo cukru", highAdd:"Dużo dodatków", highFat:"Dużo tłuszczu",
    flaggedN:"Oznaczono {n} składników.", swapSoda:"Woda gazowana lub zwykła woda — te same bąbelki, bez cukru.", swapChips:"Zwykły popcorn robiony w domu z szczyptą soli.",
    swapSugarGeneric:"Szukaj tego samego jedzenia bez dodanego cukru — sprawdź na etykiecie cukier, syropy i soki.", swapAddGeneric:"Szukaj wersji z krótką listą składników, które rozpoznajesz.", swapFatGeneric:"Szukaj wersji bez częściowo uwodornionych olejów i oleju palmowego.",
    pastedLbl:"Etykieta żywności", tabHome:"Start", tabFood:"Jedzenie", tabAllergy:"Alergia",
    prodPh:"Wpisz nazwę produktu…", prodGo:"Sprawdź", prodNote:"Wyszukiwanie po nazwie sprawdza wbudowane produkty startowe. Skany kodów przeszukują całą bazę Open Food Facts.", prodMiss:"Nie ma jeszcze w zestawie testowym — wklej poniżej jego składniki.",
    lookupPh:"Wyszukaj składnik…", lookupBtn:"Szukaj", ingListTitle:"Składniki na tej etykiecie — dotknij jednego", flaggedWord:"Oznaczony",
    allergenWord:"Główny alergen", unknownWord:"Nie ma w słowniku startowym", allergenWhat:"Jeden z 9 głównych alergenów pokarmowych.",
    allergenReason:"Osoby z alergią na {a} muszą tego unikać — musi to być podane na etykietach żywności.", unknownWhat:"Nie ma jeszcze w naszym słowniku startowym.", unknownReason:"Nie mamy jeszcze karty dla tego składnika. Brak odnotowanych obaw to nie gwarancja — w razie wątpliwości sprawdź oficjalną etykietę.",
    acctTitle:"Konto", acctFreeNote:"Plan darmowy — 3 darmowe skany. Załóż darmowe konto, aby zacząć 7-dniowy okres próbny Premium.", createAcct:"Załóż darmowe konto", signInBtn:"Zaloguj się",
    signOutBtn:"Wyloguj się", upgradeBtn:"Ulepsz plan", authCreateTitle:"Załóż darmowe konto", authSigninTitle:"Zaloguj się",
    authDesc:"Darmowe konto zaczyna 7-dniowy okres próbny Premium. Twoje hasło jest zapisywane tylko jako zaszyfrowany skrót — nigdy jako zwykły tekst.", acctFirstNote:"Najpierw załóż darmowe konto — Twój plan zostanie do niego przypisany w chwili płatności.", supportLine:"Pytania lub problem z subskrypcją? Napisz do nas: scanthisitem@gmail.com", emailPh:"Adres e-mail", passPh:"Hasło (8+ znaków)", authGoCreate:"Załóż konto",
    authGoSignin:"Zaloguj się", authToSignin:"Masz już konto? Zaloguj się", authToCreate:"Nowy tutaj? Załóż darmowe konto", planFree:"DARMOWY",
    planTrial:"OKRES PRÓBNY", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Zostało Ci {d} dzień/dni okresu próbnego Premium",
    planUntil:"Plan aktywny do {d}", premiumTitle:"Plany Scan This Item", premiumDesc:"Plan darmowy daje Ci 3 darmowe skany. Płatne plany zdejmują limit i dodają dużą historię, nielimitowane ulubione i wyszukiwanie po nazwie w całej bibliotece — a plan Premium dodaje skanowanie kosmetyków.", payOk:"Płatność potwierdzona — Twój plan jest już aktywny. Dziękujemy!", payFail:"Nie udało się jeszcze potwierdzić tej płatności. Jeśli zapłaciłeś, połączy się po zalogowaniu — albo skontaktuj się z nami, a to załatwimy.", testBanner:"🧪 TRYB TESTOWY — kasa jest tylko zastępczym polem, dopóki płatności są podłączane. Nie jest pobierana żadna prawdziwa płatność.", limitHit:"Wykorzystałeś swoje 3 darmowe skany — skanuj bez limitu z jednym z planów poniżej.", promoTitle:"Masz kod?", promoPh:"Wpisz swój kod", promoBtn:"Użyj kodu", promoOk:"Kod zastosowany — nielimitowane skany do {d}. Miłego skanowania!", promoBad:"Ten kod nie działa — sprawdź pisownię i spróbuj ponownie.", promoActive:"Twój kod jest aktywny — nielimitowane skany do {d}.", promoUsed:"Ten kod został już wykorzystany — każdy kod podarunkowy działa tylko raz.", followUs:"Obserwuj nas", updatesLink:"Aktualności", catBeauty:"Kosmetyki", catBeer:"Piwo / Wino", cosmeticsTitle:"Kosmetyki", beautyScore:"Wynik kosmetyczny", beautyNoScore:"Brak wyniku", beautyDisclaimer:"To jest informacja o składnikach, a nie porada medyczna.", cosmeticsIng:"Składniki (INCI)", cosmeticsLocked:"Skanowanie kosmetyków jest w planie Premium ($20/rok).", cosmeticsNotFound:"Tego kodu nie ma jeszcze w darmowej bazie Open Beauty Facts.", cosmeticsCoverage:"Wyszukiwanie kosmetyków obejmuje ograniczony zestaw produktów, pochodzących z bazy Open Beauty Facts oraz z wpisów, które weryfikujemy na podstawie fizycznej etykiety. Stale dodajemy nowe — wiele produktów nie ma jeszcze na liście.", premiumCosmeticsNote:"Premium dodaje wyszukiwanie kosmetyków dla ograniczonego zestawu produktów. Każdy wpis kosmetyczny weryfikujemy na podstawie fizycznej etykiety i stale dodajemy nowe — wiele produktów nie ma jeszcze na liście. Pokrycie żywności to pełna baza danych.", refTitle:"Polecaj i zarabiaj", refCount:"{x} z 10 — jeszcze {n} znajomych i Twój darmowy rok zostanie odblokowany", refOne:"{x} z 10 — jeszcze 1 znajomy i Twój darmowy rok zostanie odblokowany", refDone:"Udało się — Twój darmowy rok jest odblokowany!", refUntil:"Nielimitowane skany do {d}", refYourLink:"Twój link", refCopyLink:"Kopiuj link", refShareInvite:"Udostępnij swój link", refQrNote:"Albo pozwól znajomemu zeskanować Twój kod", refInviteText:"Używam Scan This Item — zeskanuj dowolny kod kreskowy i zobacz, co jest w Twoim jedzeniu. Wypróbuj za darmo z moim linkiem: {link}", refShareScore:"Udostępnij ten wynik", refScoreText:"Zeskanowałem {name} — {score}/100 w Scan This Item {link}", testBanner:"🧪 TRYB TESTOWY — kasa jest tylko zastępczym polem, dopóki płatności są podłączane. Nie jest pobierana żadna prawdziwa płatność.", limitHit:"Wykorzystałeś swoje 3 darmowe skany — skanuj bez limitu z jednym z planów poniżej.", promoTitle:"Masz kod?", promoPh:"Wpisz swój kod", promoBtn:"Użyj kodu", promoOk:"Kod zastosowany — nielimitowane skany do {d}. Miłego skanowania!", promoBad:"Ten kod nie działa — sprawdź pisownię i spróbuj ponownie.", promoActive:"Twój kod jest aktywny — nielimitowane skany do {d}.",
    stdF1:"Wyszukiwanie po nazwie w całej bibliotece", stdF2:"Historia do 300 skanów", stdF3:"Nielimitowane ★ ulubione", stdF4:"Wymaga internetu",
    offF1:"Wszystko ze Standard", offF2:"Skanowanie kosmetyków — uroda i pielęgnacja", offF3:"Pełne listy składników kosmetyków", offF4:"Z bazy danych Open Beauty Facts", offF5:"Find My Beer & Wine — wyszukiwarka piw i win",
    getStandard:"Weź Standard", getStandard6:"Weź Standard — $6/6 miesięcy", getStandard12:"Weź Standard — $10/rok", getPremium:"Weź Premium — $20/rok", upgradePremium:"Ulepsz do Premium — $20/rok", currentPlanBtn:"Aktualny plan",
    rcptTitle:"Skaner paragonów — dodatek", rcptBtn:"Wkrótce", rcptScanTitle:"Skanuj mój paragon",
    rcptBadge:"NOWOŚĆ — W TESTACH", rcptScanDesc:"Zrób zdjęcie paragonu z zakupów, a Scan This Item wyszuka każdą pozycję naraz i pokaże dane z etykiety każdej z nich. Zdjęcie jest odczytywane na Twoim telefonie; nigdy nie jest wysyłane ani zapisywane.", rcptScanBtn:"Skanuj mój paragon", rcptCamBtn:"Zrób zdjęcie", rcptGalBtn:"Wybierz z moich zdjęć", rcptReading:"Odczytywanie paragonu…",
    rcptChecking:"Sprawdzanie {n} pozycji…", rcptNoItems:"Nie udało się odczytać żadnych pozycji z tego zdjęcia. Spróbuj bardziej płaskiego zdjęcia, przy dobrym świetle, z paragonem wypełniającym kadr. Twój darmowy skan próbny nie został użyty.", rcptSummary:"Sprawdzono {n} pozycji · {k} wymaga uwagi", rcptNotMatched:"{u} bez dopasowania",
    rcptUnmatched:"Brak dopasowania — sprawdź tę pozycję sam", rcptRollup:"Dla {n} — {a}: {list}", rcptMatchedAs:"Dopasowano: {n}", rcptHistName:"Paragon — {n} pozycji",
    rcptDemoNote:"Masz 1 darmowy próbny skan paragonu — dotknij przycisku i wybierz zdjęcie paragonu.", rcptDemoUsed:"Twój darmowy próbny skan paragonu został użyty.", rcptGateAddon:"Skany paragonów to dodatek za +$5/rok dla członków Standard i Premium. Pojawi się wraz z pełnym wydaniem paragonów — jeszcze nie do kupienia.", rcptErr:"Coś poszło nie tak przy odczytywaniu tego zdjęcia. Spróbuj ponownie.",
    checkoutStd:"Standard — $6 za 6 miesięcy lub $10 za rok (tryb testowy)", checkoutPrm:"Premium — $20 za 12 miesięcy (tryb testowy)", checkoutUpg:"Ulepszenie do Premium — $20 za 12 miesięcy (tryb testowy). W trybie testowym zmiana jest natychmiastowa i zaczyna nowy rok.", payTestBtn:"Zapłać — TRYB TESTOWY",
    ccNote:"Tylko kasa testowa — ta karta to publiczna karta testowa Stripe. Nic nie jest pobierane.", packTitle:"Pakiet offline", packDesc:"Cała biblioteka Scan This Item, zapisana na tym urządzeniu. Po pobraniu kontrole kodów działają bez internetu.", packBtn:"Pobierz pakiet offline",
    packHave:"Pakiet offline na tym urządzeniu: {n} produktów · zaktualizowano {d}", packNone:"Brak pakietu offline na tym urządzeniu.", packLocked:"Pakiet offline jest w planie Premium ($20/rok).", packFail:"Pobieranie nie powiodło się — sprawdź połączenie i spróbuj ponownie.",
    histCapFree:"Plan darmowy zachowuje Twoje ostatnie 25 skanów i 5 ★ ulubionych.", histCapPremium:"Premium: historia do 300 skanów, nielimitowane ★ ulubione.", favCap:"Plan darmowy zachowuje 5 ★ ulubionych — Premium czyni je nielimitowanymi.", prodMissPremium:"Wyszukiwanie po nazwie w całej bibliotece to funkcja Premium — skanowanie kodów zostaje darmowe. Załóż darmowe konto, aby wypróbować Premium przez 7 dni.",
    libSearching:"Przeszukiwanie biblioteki…", libNone:"Nic w bibliotece jeszcze nie pasuje do tej nazwy — spróbuj kodu kreskowego.", offOfflineMiss:"Jesteś offline, a tego kodu nie ma w Twoim pakiecie offline. Zostanie sprawdzony na żywo, gdy wrócisz do sieci." },
  tr: { backToSignin:"Girişe geri dön", confirmPwLbl:"Yeni şifreyi onaylayın", errInvalidEmail:"Bu e-posta adresi doğru görünmüyor.", errOrigin:"Bu istek engellendi. scanthisitem.com adresini doğrudan açıp tekrar deneyin.", errRateLimited:"Çok fazla deneme — birkaç dakika bekleyip tekrar deneyin.", errServer:"Bizim tarafımızda bir şeyler ters gitti — lütfen birazdan tekrar deneyin.", forgotPw:"Şifrenizi mi unuttunuz?", newPwLbl:"Yeni şifre", pwHint:"Şifreler en az 8 karakter olmalıdır.", resetGo:"Yeni şifreyi kaydet", resetInvalid:"Bu sıfırlama bağlantısı geçersiz veya süresi dolmuş. Giriş sayfasından yeni bir tane isteyin.", resetManual:"E-posta gönderimi henüz ayarlanmadı, bu yüzden bağlantı gönderilmedi. scanthisitem@gmail.com adresine yazın, şifrenizi elle sıfırlayalım.", resetMismatch:"İki şifre birbiriyle eşleşmiyor.", resetPrompt:"Hesabınızın e-postasını girin, size şifrenizi sıfırlamanız için bir bağlantı gönderelim.", resetSend:"Sıfırlama bağlantısını e-postayla gönder", resetSent:"Bu e-postanın bir hesabı varsa, bir sıfırlama bağlantısı yola çıktı. Birkaç dakika içinde e-posta gelmezse spam klasörünü kontrol edin veya manuel sıfırlama için scanthisitem@gmail.com adresine yazın.", resetSuccess:"Şifreniz değiştirildi. Yeni şifrenizle giriş yapın.", resetTitle:"Şifrenizi sıfırlayın", basisNote:"Bu ürünün etiket verilerine dayanmaktadır — içerikler ve beyan edilen alerjenler.", sourceLbl:"Kaynak", saferEnd:"Daha az işaret", riskEnd:"Daha fazla işaret", noAllergens:"Bu ürünün etiket verilerinde hiçbir alerjen beyan edilmemiştir.", stillDesc:"Tarihi geçmiş — ne kadar daha dayanır?", swapCandy:"Taze meyve — bir elma, bir muz veya bir avuç çilek.", swapChoc:"Taze çilekler veya bir tutam tarçınla elma dilimleri.", okWord:"İşaretlenmedi", okReason:"İşaret listemizdeki hiçbir şey bu içerikle eşleşmiyor.", howLink:"Nasıl kontrol ediyoruz", whatsLink:"Yemeğinizde ne var?", title:"Scan This Item", moreWays:"Kontrol etmenin diğer yolları", subsBtn:"Abonelik", headline:"Food Label Scanner", subtitle:"Scan This Item barkodu tarar ve sade sözlerle yanıt verir.", language:"Dil",
    histTitle:"Tarama geçmişi", histNote:"Yalnızca bu cihazda saklanır. Favori olarak tutmak için ★ simgesine dokunun — bir öğeye dokunursanız yeniden kontrol edilir.", histEmpty:"Henüz tarama yok. Bir barkod tarayın, burada görünecektir.", histClear:"Geçmişi temizle (★ favorileri korur)",
    foodTitle:"Yiyecek Analizcisi", foodDesc:"Bu etikette gerçekten ne var?", dairyNote:"Kendi yiyeceğinizde süt ürünleri veya alerjenler mi kontrol ediyorsunuz?", foodPh:"Herhangi bir yiyecek etiketindeki içerik listesini yapıştırın…",
    sampleCandy:"Dene: Şekerleme", sampleSoda:"Dene: Gazoz", sampleYogurt:"Dene: Sade Yoğurt", analyze:"Analiz Et",
    clean:"TEMİZ", some:"BİRKAÇ İŞARET", many:"ÇOK İŞARET", flagsTitle:"İşaretlenen içerikler",
    allergensTitle:"Bulunan alerjenler", sugarsLine:"Bulunan ilave şeker adları", noFlags:"Bu etikette işaret listemizden hiçbir şey bulunamadı.", allergensIncomplete:"Bu veritabanı kaydında belirtilmemiş", foodFooter:"Test için başlangıç listesi — tıbbi tavsiye değildir.", regionLbl:"Bölgenizi seçin", regionUS:"Amerika Birleşik Devletleri",
    regionCA:"Kanada", regionAU:"Avustralya", regionUK:"Birleşik Krallık", regionFR:"Fransa",
    regionDE:"Almanya", regionES:"İspanya", regionWorld:"Dünya (diğer her yer)", scanBtn:"BARKODU TARA",
    recallsBtn:"Geri Çağırmalar", recallsDesc:"Yiyecek geri çağırma uyarıları.", stillBtn:"Hâlâ İyi mi?",
    allergiesBtn:"Alerjiler", scanNote:"Bir barkod tarayın, bir ürün adı yazın veya içerikleri yapıştırın. Taratılan barkodlar ücretsiz Open Food Facts veritabanında canlı olarak aranır.",
    scanTitle:"Barkod tara", scanClose:"Kapat", barcodePh:"Barkod numaralarını yazın…", barcodeGo:"Ara",
    camOff:"Kamera ile tarama burada kullanılamıyor — barkod numaralarını yazın.", lookingUp:"Aranıyor…", offName:"Taranan ürün", offNoIng:"Bu ürün için veritabanında henüz içerik listesi yok — etiketteki içerikleri yapıştırın.",
    offNotFound:"Bu barkod henüz veritabanında yok — hâlâ yiyecek ve kozmetik ekliyoruz. Bir puan almak için etiketteki içerikleri yapıştırın veya ürün adını deneyin.", nfPaste:"İçerikleri yapıştır", nfName:"Ürün adına göre ara", srcLabel:"Kaynak:", offNotFoundStore:"Bu, mağazanın bastığı bir barkoda benziyor (taze tezgâh / şarküteri ürünleri) — bunlar hiçbir ürün veritabanında olmaz. Basılı etiketi kontrol edin veya içeriklerini yapıştırın.", nutriScore:"Besin puanı", nutriScoreComputed:"Besin puanı (Nutri-Score yöntemi)", catAdd:"Katkı Maddeleri ve Kimyasallar", catSugar:"İlave Şekerler",
    catFat:"Yağlar ve İşleme", iron:"Demir", ironPerServing:"porsiyon başına", ironPer100g:"100 g başına", calories:"Kalori", caloriesPerServing:"porsiyon başına", caloriesPer100g:"100 g başına", caloriesDayShare:"≈ %{p} (2.000 kalorilik bir gün)", caloriesWholePackage:"Tüm paket", caloriesServings:"{n} porsiyon",
    ironDV:"günlük değerin %{p}'i", ironNone:"Demir: bu ürün için belirtilmemiş", lvlLow:"DÜŞÜK", lvlMed:"ORTA",
    lvlHigh:"YÜKSEK", styleLbl:"Stil",
    whoLbl:"Kim yiyor?", nobody:"Kimse", familyBtn:"Aile", familyTitle:"Aile",
    familyDesc:"En fazla 3 kişi, yalnızca bu cihazda saklanır. Her kişinin kaçınması gereken alerjenleri seçin, sonra bir yiyeceği kontrol etmeden önce üstten adına dokunun.", personLbl:"Kişi", namePh:"Ad (örn. Baba)", watchLbl:"Bu alerjenlere dikkat:",
    listenBtn:"Dinle", shareBtn:"Paylaş", copied:"Kopyalandı!", swapTitle:"Daha iyi seçim",
    forTxt:"{n} için: {a} içerir.", highSugar:"Yüksek şeker", highAdd:"Yüksek katkı maddesi", highFat:"Yüksek yağ",
    flaggedN:"{n} içerik işaretlendi.", swapSoda:"Maden suyu veya sade su — aynı gaz, şeker olmadan.", swapChips:"Bir tutam tuzla sade, havayla patlamış mısır.",
    swapSugarGeneric:"İlave şekeri olmayan aynı yiyeceği arayın — etikette şeker, şurup ve meyve sularını kontrol edin.", swapAddGeneric:"Tanıdığınız kısa bir içerik listesi olan bir sürüm arayın.", swapFatGeneric:"Kısmen hidrojenize yağlar veya palmiye yağı olmayan bir sürüm arayın.",
    pastedLbl:"Yiyecek etiketi", tabHome:"Ana sayfa", tabFood:"Yiyecek", tabAllergy:"Alerji",
    prodPh:"Bir ürün adı yazın…", prodGo:"Kontrol Et", prodNote:"Ad ile arama, yerleşik başlangıç ürünlerini kontrol eder. Barkod taramaları tüm Open Food Facts veritabanını arar.", prodMiss:"Henüz test setinde yok — bunun yerine içeriklerini aşağıya yapıştırın.",
    lookupPh:"Bir içerik ara…", lookupBtn:"Ara", ingListTitle:"Bu etiketteki içerikler — birine dokunun", flaggedWord:"İşaretlendi",
    allergenWord:"Büyük alerjen", unknownWord:"Başlangıç sözlüğünde yok", allergenWhat:"9 büyük yiyecek alerjeninden biri.",
    allergenReason:"{a} alerjisi olan kişiler bundan kaçınmalıdır — yiyecek etiketlerinde belirtilmesi zorunludur.", unknownWhat:"Henüz başlangıç sözlüğümüzde yok.", unknownReason:"Bunun için henüz bir kartımız yok. Kayıtlı bir kaygının olmaması bir garanti değildir — emin değilseniz resmi etiketi kontrol edin.",
    acctTitle:"Hesap", acctFreeNote:"Ücretsiz plan — 3 ücretsiz tarama. 7 günlük Premium denemesi başlatmak için ücretsiz bir hesap oluşturun.", createAcct:"Ücretsiz hesap oluştur", signInBtn:"Giriş yap",
    signOutBtn:"Çıkış yap", upgradeBtn:"Yükselt", authCreateTitle:"Ücretsiz hesabınızı oluşturun", authSigninTitle:"Giriş yap",
    authDesc:"Ücretsiz bir hesap, 7 günlük Premium denemesi başlatır. Parolanız yalnızca karıştırılmış bir özet olarak saklanır — asla düz metin olarak değil.", acctFirstNote:"Önce ücretsiz hesabınızı oluşturun — planınız ödeme yaptığınız anda hesabınıza bağlanır.", supportLine:"Sorularınız veya aboneliğinizle ilgili bir sorun mu var? Bize e-posta gönderin: scanthisitem@gmail.com", emailPh:"E-posta adresi", passPh:"Parola (8+ karakter)", authGoCreate:"Hesap oluştur",
    authGoSignin:"Giriş yap", authToSignin:"Zaten hesabınız var mı? Giriş yapın", authToCreate:"Burada yeni misiniz? Ücretsiz hesap oluşturun", planFree:"ÜCRETSİZ",
    planTrial:"DENEME", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Premium denemenizden {d} gün kaldı",
    planUntil:"Plan {d} tarihine kadar etkin", premiumTitle:"Scan This Item Planları", premiumDesc:"Ücretsiz plan size 3 ücretsiz tarama verir. Ücretli planlar sınırı kaldırır ve büyük geçmişi, sınırsız favorileri ve tüm kitaplıkta ad ile aramayı ekler — Premium planı kozmetik taramayı ekler.", payOk:"Ödeme onaylandı — planınız şimdi aktif. Teşekkürler!", payFail:"Bu ödemeyi henüz onaylayamadık. Ödeme yaptıysanız, giriş yaptığınızda bağlanır — ya da bize ulaşın, halledelim.", testBanner:"🧪 TEST MODU — ödemeler bağlanırken ödeme sayfası bir yer tutucudur. Gerçek bir ödeme alınmaz.", limitHit:"3 ücretsiz taramanızı kullandınız — aşağıdaki planlardan biriyle sınırsız tarayın.", promoTitle:"Kodunuz var mı?", promoPh:"Kodunuzu yazın", promoBtn:"Kodu kullan", promoOk:"Kod uygulandı — {d} tarihine kadar sınırsız tarama. İyi taramalar!", promoBad:"Bu kod çalışmıyor — yazımını kontrol edip tekrar deneyin.", promoActive:"Kodunuz etkin — {d} tarihine kadar sınırsız tarama.", promoUsed:"Bu kod zaten kullanıldı — her hediye kodu yalnızca bir kez çalışır.", followUs:"Bizi takip edin", updatesLink:"Güncellemeler", catBeauty:"Kozmetik", catBeer:"Bira / Şarap", cosmeticsTitle:"Kozmetik", beautyScore:"Güzellik puanı", beautyNoScore:"Puan yok", beautyDisclaimer:"Bu, içerik bilgisidir, tıbbi tavsiye değildir.", cosmeticsIng:"İçindekiler (INCI)", cosmeticsLocked:"Kozmetik tarama Premium planıyla gelir ($20/yıl).", cosmeticsNotFound:"Bu barkod henüz ücretsiz Open Beauty Facts veritabanında yok.", cosmeticsCoverage:"Kozmetik araması, Open Beauty Facts veritabanından ve fiziksel etiketten doğruladığımız kayıtlardan gelen sınırlı bir ürün setini kapsar. Düzenli olarak yenilerini ekleriz — birçok ürün henüz listelenmemiştir.", premiumCosmeticsNote:"Premium, sınırlı bir ürün seti için kozmetik aramasını ekler. Her kozmetik kaydını fiziksel etiketten doğrularız ve düzenli olarak yenilerini ekleriz — birçok ürün henüz listelenmemiştir. Gıda kapsamı, veritabanının tamamıdır.", refTitle:"Tavsiye et & kazan", refCount:"10 üzerinden {x} — {n} arkadaş daha ve ücretsiz yılınız açılır", refOne:"10 üzerinden {x} — 1 arkadaş daha ve ücretsiz yılınız açılır", refDone:"Başardınız — ücretsiz yılınız açıldı!", refUntil:"{d} tarihine kadar sınırsız tarama", refYourLink:"Bağlantınız", refCopyLink:"Bağlantıyı kopyala", refShareInvite:"Bağlantınızı paylaşın", refQrNote:"Veya bir arkadaşınızın kodunuzu taramasına izin verin", refInviteText:"Scan This Item kullanıyorum — herhangi bir market barkodunu tarayın ve yemeğinizde ne olduğunu görün. Bağlantımla ücretsiz deneyin: {link}", refShareScore:"Bu sonucu paylaş", refScoreText:"{name} taradım — Scan This Item’da {score}/100 {link}", testBanner:"🧪 TEST MODU — ödemeler bağlanırken ödeme sayfası bir yer tutucudur. Gerçek bir ödeme alınmaz.", limitHit:"3 ücretsiz taramanızı kullandınız — aşağıdaki planlardan biriyle sınırsız tarayın.", promoTitle:"Kodunuz var mı?", promoPh:"Kodunuzu yazın", promoBtn:"Kodu kullan", promoOk:"Kod uygulandı — {d} tarihine kadar sınırsız tarama. İyi taramalar!", promoBad:"Bu kod çalışmıyor — yazımını kontrol edip tekrar deneyin.", promoActive:"Kodunuz etkin — {d} tarihine kadar sınırsız tarama.",
    stdF1:"Tüm kitaplıkta ad ile arama", stdF2:"300 taramaya kadar geçmiş", stdF3:"Sınırsız ★ favori", stdF4:"İnternet gerekir",
    offF1:"Standard'daki her şey", offF2:"Kozmetik tarama — güzellik ve kişisel bakım", offF3:"Kozmetikler için tam içerik listeleri", offF4:"Open Beauty Facts veritabanından", offF5:"Find My Beer & Wine — bira ve şarap arama",
    getStandard:"Standard'ı Al", getStandard6:"Standard'ı Al — $6/6 ay", getStandard12:"Standard'ı Al — $10/yıl", getPremium:"Premium'u Al — $20/yıl", upgradePremium:"Premium'a Yükselt — $20/yıl", currentPlanBtn:"Mevcut plan",
    rcptTitle:"Fiş tarayıcı — eklenti", rcptBtn:"Çok yakında", rcptScanTitle:"Fişimi tara",
    rcptBadge:"YENİ — TEST AŞAMASINDA", rcptScanDesc:"Market fişinizin fotoğrafını çekin; Scan This Item üzerindeki her öğeyi bir kerede arar ve her birinin etiket verilerini gösterir. Fotoğraf telefonunuzda okunur; asla yüklenmez veya saklanmaz.", rcptScanBtn:"Fişimi tara", rcptCamBtn:"Fotoğraf çek", rcptGalBtn:"Fotoğraflarımdan seç", rcptReading:"Fişiniz okunuyor…",
    rcptChecking:"{n} öğe kontrol ediliyor…", rcptNoItems:"Bu fotoğraftan hiçbir öğe okunamadı. Daha düz bir fotoğraf deneyin; iyi ışık olsun ve fiş çerçeveyi doldursun. Ücretsiz demo taramanız kullanılmadı.", rcptSummary:"{n} öğe kontrol edildi · {k} tanesine bakılmalı", rcptNotMatched:"{u} eşleşmedi",
    rcptUnmatched:"Eşleşmedi — bunu kendiniz kontrol edin", rcptRollup:"{n} için — {a}: {list}", rcptMatchedAs:"Eşleşen: {n}", rcptHistName:"Fiş — {n} öğe",
    rcptDemoNote:"1 ücretsiz demo fiş taramanız var — düğmeye dokunun ve bir fiş fotoğrafı seçin.", rcptDemoUsed:"Ücretsiz demo fiş taramanız kullanıldı.", rcptGateAddon:"Fiş taramaları, Standard ve Premium üyeleri için +$5/yıllık eklentidir. Tam fiş sürümüyle açılır — henüz satın alınamaz.", rcptErr:"Bu fotoğraf okunurken bir şeyler ters gitti. Lütfen tekrar deneyin.",
    checkoutStd:"Standard — 6 ay için $6 veya bir yıl için $10 (test modu)", checkoutPrm:"Premium — 12 ay için $20 (test modu)", checkoutUpg:"Premium'a yükseltme — 12 ay için $20 (test modu). Test modunda geçiş anında olur ve yeni bir yıl başlar.", payTestBtn:"Öde — TEST MODU",
    ccNote:"Yalnızca test ödemesi — bu kart, Stripe'ın herkese açık test kartıdır. Hiçbir ücret alınmaz.", packTitle:"Çevrimdışı paket", packDesc:"Tüm Scan This Item kitaplığı, bu cihazda saklanır. İndirildikten sonra barkod kontrolleri internetsiz çalışır.", packBtn:"Çevrimdışı paketi indir",
    packHave:"Bu cihazdaki çevrimdışı paket: {n} ürün · {d} tarihinde güncellendi", packNone:"Bu cihazda henüz çevrimdışı paket yok.", packLocked:"Çevrimdışı paket Premium planıyla gelir ($20/yıl).", packFail:"İndirme başarısız oldu — bağlantınızı kontrol edip tekrar deneyin.",
    histCapFree:"Ücretsiz plan son 25 taramanızı ve 5 ★ favorinizi korur.", histCapPremium:"Premium: 300 taramaya kadar geçmiş, sınırsız ★ favori.", favCap:"Ücretsiz plan 5 ★ favori korur — Premium onları sınırsız yapar.", prodMissPremium:"Tüm kitaplıkta ad ile arama bir Premium özelliğidir — barkod tarama ücretsiz kalır. Premium'u 7 gün denemek için ücretsiz hesap oluşturun.",
    libSearching:"Kitaplık aranıyor…", libNone:"Kitaplıkta bu adla eşleşen bir şey henüz yok — bunun yerine barkodu deneyin.", offOfflineMiss:"Çevrimdışısınız ve bu barkod çevrimdışı paketinizde yok. Tekrar çevrimiçi olduğunuzda canlı kontrol edilecektir." },
  ru: { backToSignin:"Назад ко входу", confirmPwLbl:"Подтвердите новый пароль", errInvalidEmail:"Этот адрес электронной почты выглядит неверно.", errOrigin:"Этот запрос был заблокирован. Откройте scanthisitem.com напрямую и попробуйте снова.", errRateLimited:"Слишком много попыток — подождите несколько минут и попробуйте снова.", errServer:"Что-то пошло не так на нашей стороне — попробуйте ещё раз через минуту.", forgotPw:"Забыли пароль?", newPwLbl:"Новый пароль", pwHint:"Пароль должен содержать не менее 8 символов.", resetGo:"Сохранить новый пароль", resetInvalid:"Эта ссылка для сброса недействительна или истекла. Запросите новую на странице входа.", resetManual:"Отправка почты пока не настроена, поэтому ссылка не была отправлена. Напишите на scanthisitem@gmail.com, и мы сбросим ваш пароль вручную.", resetMismatch:"Пароли не совпадают.", resetPrompt:"Введите адрес электронной почты вашего аккаунта, и мы отправим вам ссылку для сброса пароля.", resetSend:"Отправить ссылку на почту", resetSent:"Если у этого адреса есть аккаунт, ссылка для сброса уже отправлена. Если письмо не придёт через несколько минут, проверьте спам или напишите на scanthisitem@gmail.com для ручного сброса.", resetSuccess:"Ваш пароль изменён. Войдите с новым паролем.", resetTitle:"Сброс пароля", basisNote:"На основе данных этикетки этого продукта — ингредиенты и заявленные аллергены.", sourceLbl:"Источник", saferEnd:"Меньше отметок", riskEnd:"Больше отметок", noAllergens:"В данных этикетки этого продукта аллергены не заявлены.", stillDesc:"Срок истёк — как долго ещё хранится?", swapCandy:"Свежие фрукты — яблоко, банан или горсть ягод.", swapChoc:"Свежие ягоды или ломтики яблока с щепоткой корицы.", okWord:"Не отмечено", okReason:"Ничто в нашем списке отметок не соответствует этому ингредиенту.", howLink:"Как мы проверяем", whatsLink:"Что в вашей еде?", title:"Scan This Item", moreWays:"Другие способы проверки", subsBtn:"Подписка", headline:"Food Label Scanner", subtitle:"Scan This Item сканирует штрихкод и отвечает простыми словами.", language:"Язык",
    histTitle:"История сканирований", histNote:"Сохраняется только на этом устройстве. Нажмите ★, чтобы оставить избранное, — нажмите на запись, чтобы проверить её снова.", histEmpty:"Сканирований пока нет. Отсканируйте штрихкод, и он появится здесь.", histClear:"Очистить историю (★ избранное сохраняется)",
    foodTitle:"Анализатор еды", foodDesc:"Что на самом деле в этой этикетке?", dairyNote:"Проверяете свою еду на молочные продукты или аллергены?", foodPh:"Вставьте список ингредиентов с любой этикетки…",
    sampleCandy:"Попробовать: Конфеты", sampleSoda:"Попробовать: Газировка", sampleYogurt:"Попробовать: Натуральный йогурт", analyze:"Анализировать",
    clean:"ЧИСТО", some:"НЕСКОЛЬКО ОТМЕТОК", many:"МНОГО ОТМЕТОК", flagsTitle:"Отмеченные ингредиенты",
    allergensTitle:"Найденные аллергены", sugarsLine:"Найденные названия добавленного сахара", noFlags:"В этой этикетке не найдено ничего из нашего списка отметок.", allergensIncomplete:"Не указано в этой записи базы данных", foodFooter:"Стартовый список для тестирования — не медицинская рекомендация.", regionLbl:"Выберите ваш регион", regionUS:"США",
    regionCA:"Канада", regionAU:"Австралия", regionUK:"Великобритания", regionFR:"Франция",
    regionDE:"Германия", regionES:"Испания", regionWorld:"Мир (все остальные места)", scanBtn:"СКАНИРОВАТЬ ШТРИХКОД",
    recallsBtn:"Отзывы продуктов", recallsDesc:"Предупреждения об отзыве еды.", stillBtn:"Ещё годно?",
    allergiesBtn:"Аллергии", scanNote:"Отсканируйте штрихкод, введите название продукта или вставьте ингредиенты. Отсканированные штрихкоды проверяются в реальном времени в бесплатной базе Open Food Facts.",
    scanTitle:"Сканировать штрихкод", scanClose:"Закрыть", barcodePh:"Введите цифры штрихкода…", barcodeGo:"Найти",
    camOff:"Сканирование камерой здесь недоступно — введите цифры штрихкода.", lookingUp:"Поиск…", offName:"Отсканированный продукт", offNoIng:"Для этого продукта в базе пока нет списка ингредиентов — вставьте ингредиенты с этикетки.",
    offNotFound:"Этого штрихкода пока нет в базе — мы всё ещё добавляем продукты и косметику. Вставьте ингредиенты с этикетки, чтобы получить оценку, или попробуйте название продукта.", nfPaste:"Вставить ингредиенты", nfName:"Поиск по названию продукта", srcLabel:"Источник:", offNotFoundStore:"Похоже, это штрихкод, напечатанный магазином (свежий прилавок / деликатесы), — таких нет ни в одной базе продуктов. Проверьте напечатанную этикетку или вставьте её ингредиенты.", nutriScore:"Оценка питательности", nutriScoreComputed:"Оценка питательности (метод Nutri-Score)", catAdd:"Добавки и химия", catSugar:"Добавленный сахар",
    catFat:"Жиры и обработка", iron:"Железо", ironPerServing:"на порцию", ironPer100g:"на 100 г", calories:"Калории", caloriesPerServing:"на порцию", caloriesPer100g:"на 100 г", caloriesDayShare:"≈ {p}% от 2 000 калорий в день", caloriesWholePackage:"Вся упаковка", caloriesServings:"порций: {n}",
    ironDV:"{p}% дневной нормы", ironNone:"Железо: не указано для этого продукта", lvlLow:"НИЗКИЙ", lvlMed:"СРЕДНИЙ",
    lvlHigh:"ВЫСОКИЙ", styleLbl:"Стиль",
    whoLbl:"Кто ест?", nobody:"Никто", familyBtn:"Семья", familyTitle:"Семья",
    familyDesc:"До 3 человек, сохраняется только на этом устройстве. Выберите аллергены, которых должен избегать каждый человек, затем нажмите на его имя вверху перед проверкой еды.", personLbl:"Человек", namePh:"Имя (например, Папа)", watchLbl:"Следить за этими аллергенами:",
    listenBtn:"Слушать", shareBtn:"Поделиться", copied:"Скопировано!", swapTitle:"Лучший выбор",
    forTxt:"Для {n}: содержит {a}.", highSugar:"Много сахара", highAdd:"Много добавок", highFat:"Много жира",
    flaggedN:"Отмечено ингредиентов: {n}.", swapSoda:"Газированная или обычная вода — те же пузырьки, без сахара.", swapChips:"Обычный попкорн, приготовленный дома, с щепоткой соли.",
    swapSugarGeneric:"Ищите ту же еду без добавленного сахара — проверяйте на этикетке сахар, сиропы и соки.", swapAddGeneric:"Ищите вариант с коротким списком ингредиентов, которые вы узнаете.", swapFatGeneric:"Ищите вариант без частично гидрогенизированных масел и пальмового масла.",
    pastedLbl:"Этикетка еды", tabHome:"Главная", tabFood:"Еда", tabAllergy:"Аллергия",
    prodPh:"Введите название продукта…", prodGo:"Проверить", prodNote:"Поиск по названию проверяет встроенные стартовые продукты. Сканирования штрихкодов ищут по всей базе Open Food Facts.", prodMiss:"Пока нет в тестовом наборе — вставьте его ингредиенты ниже.",
    lookupPh:"Найти ингредиент…", lookupBtn:"Найти", ingListTitle:"Ингредиенты в этой этикетке — нажмите на один", flaggedWord:"Отмечен",
    allergenWord:"Главный аллерген", unknownWord:"Нет в стартовом словаре", allergenWhat:"Один из 9 главных пищевых аллергенов.",
    allergenReason:"Люди с аллергией на {a} должны избегать этого — это должно быть указано на этикетках продуктов.", unknownWhat:"Пока нет в нашем стартовом словаре.", unknownReason:"У нас пока нет карточки для этого. Отсутствие записанных опасений — не гарантия: при сомнениях проверьте официальную этикетку.",
    acctTitle:"Аккаунт", acctFreeNote:"Бесплатный план — 3 бесплатных сканирования. Создайте бесплатный аккаунт, чтобы начать 7-дневный пробный Premium.", createAcct:"Создать бесплатный аккаунт", signInBtn:"Войти",
    signOutBtn:"Выйти", upgradeBtn:"Улучшить план", authCreateTitle:"Создайте бесплатный аккаунт", authSigninTitle:"Войти",
    authDesc:"Бесплатный аккаунт начинает 7-дневный пробный Premium. Ваш пароль хранится только в виде зашифрованного хэша — никогда открытым текстом.", acctFirstNote:"Сначала создайте бесплатный аккаунт — ваш план привяжется к нему в момент оплаты.", supportLine:"Вопросы или проблема с подпиской? Напишите нам: scanthisitem@gmail.com", emailPh:"Адрес электронной почты", passPh:"Пароль (8+ символов)", authGoCreate:"Создать аккаунт",
    authGoSignin:"Войти", authToSignin:"Уже есть аккаунт? Войдите", authToCreate:"Впервые здесь? Создайте бесплатный аккаунт", planFree:"БЕСПЛАТНЫЙ",
    planTrial:"ПРОБНЫЙ", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Осталось дней пробного Premium: {d}",
    planUntil:"План активен до {d}", premiumTitle:"Планы Scan This Item", premiumDesc:"Бесплатный план даёт 3 бесплатных сканирования. Платные планы убирают лимит и добавляют большую историю, безлимитное избранное и поиск по названию по всей библиотеке — а план Premium добавляет сканирование косметики.", payOk:"Платёж подтверждён — ваш план теперь активен. Спасибо!", payFail:"Мы пока не смогли подтвердить этот платёж. Если вы заплатили, он привяжется при входе — или напишите нам, и мы всё уладим.", testBanner:"🧪 ТЕСТОВЫЙ РЕЖИМ — касса является заглушкой, пока подключаются платежи. Никакой реальный платёж не взимается.", limitHit:"Вы использовали свои 3 бесплатных сканирования — сканируйте без лимита с одним из планов ниже.", promoTitle:"Есть код?", promoPh:"Введите ваш код", promoBtn:"Применить код", promoOk:"Код применён — безлимитные сканирования до {d}. Приятного сканирования!", promoBad:"Этот код не работает — проверьте написание и попробуйте ещё раз.", promoActive:"Ваш код активен — безлимитные сканирования до {d}.", promoUsed:"Этот код уже использован — каждый подарочный код работает только один раз.", followUs:"Подпишитесь на нас", updatesLink:"Новости", catBeauty:"Косметика", catBeer:"Пиво / Вино", cosmeticsTitle:"Косметика", beautyScore:"Оценка косметики", beautyNoScore:"Нет оценки", beautyDisclaimer:"Это информация о составе, а не медицинская рекомендация.", cosmeticsIng:"Ингредиенты (INCI)", cosmeticsLocked:"Сканирование косметики входит в план Premium ($20/год).", cosmeticsNotFound:"Этого штрихкода пока нет в бесплатной базе Open Beauty Facts.", cosmeticsCoverage:"Поиск косметики охватывает ограниченный набор продуктов из базы данных Open Beauty Facts и записей, которые мы проверяем по физической этикетке. Мы постоянно добавляем новые — многие продукты ещё не внесены.", premiumCosmeticsNote:"Premium добавляет поиск косметики для ограниченного набора продуктов. Каждую запись о косметике мы проверяем по физической этикетке и постоянно добавляем новые — многие продукты ещё не внесены. Охват продуктов питания — вся база данных.", refTitle:"Приглашайте и получайте", refCount:"{x} из 10 — ещё {n} друзей, и ваш бесплатный год откроется", refOne:"{x} из 10 — ещё 1 друг, и ваш бесплатный год откроется", refDone:"Получилось — ваш бесплатный год открыт!", refUntil:"Безлимитные сканирования до {d}", refYourLink:"Ваша ссылка", refCopyLink:"Копировать ссылку", refShareInvite:"Поделитесь своей ссылкой", refQrNote:"Или дайте другу отсканировать ваш код", refInviteText:"Я пользуюсь Scan This Item — сканируйте любой штрихкод продуктов и смотрите, что в вашей еде. Попробуйте бесплатно по моей ссылке: {link}", refShareScore:"Поделиться этим результатом", refScoreText:"Я отсканировал {name} — {score}/100 в Scan This Item {link}", testBanner:"🧪 ТЕСТОВЫЙ РЕЖИМ — касса является заглушкой, пока подключаются платежи. Никакой реальный платёж не взимается.", limitHit:"Вы использовали свои 3 бесплатных сканирования — сканируйте без лимита с одним из планов ниже.", promoTitle:"Есть код?", promoPh:"Введите ваш код", promoBtn:"Применить код", promoOk:"Код применён — безлимитные сканирования до {d}. Приятного сканирования!", promoBad:"Этот код не работает — проверьте написание и попробуйте ещё раз.", promoActive:"Ваш код активен — безлимитные сканирования до {d}.",
    stdF1:"Поиск по названию по всей библиотеке", stdF2:"История до 300 сканирований", stdF3:"Безлимитное ★ избранное", stdF4:"Нужен интернет",
    offF1:"Всё из Standard", offF2:"Сканирование косметики — красота и уход", offF3:"Полные списки ингредиентов косметики", offF4:"Из базы данных Open Beauty Facts", offF5:"Find My Beer & Wine — поиск пива и вина",
    getStandard:"Взять Standard", getStandard6:"Взять Standard — $6/6 месяцев", getStandard12:"Взять Standard — $10/год", getPremium:"Взять Premium — $20/год", upgradePremium:"Улучшить до Premium — $20/год", currentPlanBtn:"Текущий план",
    rcptTitle:"Сканер чеков — дополнение", rcptBtn:"Скоро", rcptScanTitle:"Сканировать мой чек",
    rcptBadge:"НОВОЕ — В ТЕСТИРОВАНИИ", rcptScanDesc:"Сфотографируйте чек из магазина, и Scan This Item найдёт каждую позицию на нём сразу и покажет данные этикетки каждой позиции. Фото читается на вашем телефоне; оно никогда не загружается и не сохраняется.", rcptScanBtn:"Сканировать мой чек", rcptCamBtn:"Сделать фото", rcptGalBtn:"Выбрать из моих фото", rcptReading:"Читаем ваш чек…",
    rcptChecking:"Проверяем позиций: {n}…", rcptNoItems:"Не удалось прочитать позиции с этого фото. Попробуйте более ровное фото с хорошим светом, чтобы чек заполнял кадр. Ваше бесплатное пробное сканирование не было использовано.", rcptSummary:"Проверено позиций: {n} · требуют внимания: {k}", rcptNotMatched:"без совпадений: {u}",
    rcptUnmatched:"Нет совпадения — проверьте эту позицию сами", rcptRollup:"Для {n} — {a}: {list}", rcptMatchedAs:"Совпадение: {n}", rcptHistName:"Чек — позиций: {n}",
    rcptDemoNote:"У вас есть 1 бесплатное пробное сканирование чека — нажмите кнопку и выберите фото чека.", rcptDemoUsed:"Ваше бесплатное пробное сканирование чека использовано.", rcptGateAddon:"Сканирования чеков — это дополнение за +$5/год для участников Standard и Premium. Оно появится с полным выпуском чеков — пока купить нельзя.", rcptErr:"Что-то пошло не так при чтении этого фото. Попробуйте ещё раз.",
    checkoutStd:"Standard — $6 за 6 месяцев или $10 за год (тестовый режим)", checkoutPrm:"Premium — $20 за 12 месяцев (тестовый режим)", checkoutUpg:"Улучшение до Premium — $20 за 12 месяцев (тестовый режим). В тестовом режиме переход мгновенный и начинает новый год.", payTestBtn:"Оплатить — ТЕСТОВЫЙ РЕЖИМ",
    ccNote:"Только тестовая касса — эта карта является публичной тестовой картой Stripe. Ничего не взимается.", packTitle:"Офлайн-пакет", packDesc:"Вся библиотека Scan This Item, сохранённая на этом устройстве. После загрузки проверки штрихкодов работают без интернета.", packBtn:"Скачать офлайн-пакет",
    packHave:"Офлайн-пакет на этом устройстве: продуктов: {n} · обновлено {d}", packNone:"На этом устройстве пока нет офлайн-пакета.", packLocked:"Офлайн-пакет входит в план Premium ($20/год).", packFail:"Загрузка не удалась — проверьте соединение и попробуйте снова.",
    histCapFree:"Бесплатный план хранит ваши последние 25 сканирований и 5 ★ избранных.", histCapPremium:"Premium: история до 300 сканирований, безлимитное ★ избранное.", favCap:"Бесплатный план хранит 5 ★ избранных — Premium делает их безлимитными.", prodMissPremium:"Поиск по названию по всей библиотеке — функция Premium; сканирование штрихкодов остаётся бесплатным. Создайте бесплатный аккаунт, чтобы попробовать Premium 7 дней.",
    libSearching:"Поиск по библиотеке…", libNone:"В библиотеке пока ничего не совпадает с этим названием — попробуйте штрихкод.", offOfflineMiss:"Вы офлайн, и этого штрихкода нет в вашем офлайн-пакете. Он будет проверен в реальном времени, когда вы снова будете онлайн." },
  uk: { backToSignin:"Назад до входу", confirmPwLbl:"Підтвердьте новий пароль", errInvalidEmail:"Ця адреса електронної пошти виглядає неправильною.", errOrigin:"Цей запит було заблоковано. Відкрийте scanthisitem.com напряму і спробуйте ще раз.", errRateLimited:"Забагато спроб — зачекайте кілька хвилин і спробуйте ще раз.", errServer:"Щось пішло не так на нашому боці — спробуйте ще раз за хвилину.", forgotPw:"Забули пароль?", newPwLbl:"Новий пароль", pwHint:"Пароль має містити щонайменше 8 символів.", resetGo:"Зберегти новий пароль", resetInvalid:"Це посилання для скидання недійсне або закінчилося. Запросіть нове на сторінці входу.", resetManual:"Надсилання пошти ще не налаштовано, тому посилання не було надіслано. Напишіть на scanthisitem@gmail.com, і ми скинемо ваш пароль вручну.", resetMismatch:"Паролі не збігаються.", resetPrompt:"Введіть адресу електронної пошти вашого облікового запису, і ми надішлемо вам посилання для скидання пароля.", resetSend:"Надіслати посилання на пошту", resetSent:"Якщо в цієї адреси є обліковий запис, посилання для скидання вже надіслано. Якщо лист не прийде за кілька хвилин, перевірте спам або напишіть на scanthisitem@gmail.com для ручного скидання.", resetSuccess:"Ваш пароль змінено. Увійдіть із новим паролем.", resetTitle:"Скидання пароля", basisNote:"На основі даних етикетки цього продукту — інгредієнти та заявлені алергени.", sourceLbl:"Джерело", saferEnd:"Менше позначок", riskEnd:"Більше позначок", noAllergens:"У даних етикетки цього продукту алергени не заявлені.", stillDesc:"Термін минув — як довго ще зберігається?", swapCandy:"Свіжі фрукти — яблуко, банан або жменя ягід.", swapChoc:"Свіжі ягоди або скибочки яблука з дрібкою кориці.", okWord:"Не позначено", okReason:"Ніщо в нашому списку позначок не відповідає цьому інгредієнту.", howLink:"Як ми перевіряємо", whatsLink:"Що у вашій їжі?", title:"Scan This Item", moreWays:"Інші способи перевірки", subsBtn:"Підписка", headline:"Food Label Scanner", subtitle:"Scan This Item сканує штрихкод і відповідає простими словами.", language:"Мова",
    histTitle:"Історія сканувань", histNote:"Зберігається лише на цьому пристрої. Натисніть ★, щоб залишити обране, — натисніть запис, щоб перевірити його знову.", histEmpty:"Сканувань ще немає. Відскануйте штрихкод, і він з'явиться тут.", histClear:"Очистити історію (★ обране зберігається)",
    foodTitle:"Аналізатор їжі", foodDesc:"Що насправді в цій етикетці?", dairyNote:"Перевіряєте свою їжу на молочні продукти чи алергени?", foodPh:"Вставте список інгредієнтів з будь-якої етикетки…",
    sampleCandy:"Спробувати: Цукерки", sampleSoda:"Спробувати: Газований напій", sampleYogurt:"Спробувати: Натуральний йогурт", analyze:"Аналізувати",
    clean:"ЧИСТО", some:"КІЛЬКА ПОЗНАЧОК", many:"БАГАТО ПОЗНАЧОК", flagsTitle:"Позначені інгредієнти",
    allergensTitle:"Знайдені алергени", sugarsLine:"Знайдені назви доданого цукру", noFlags:"У цій етикетці не знайдено нічого з нашого списку позначок.", allergensIncomplete:"Не вказано в цьому записі бази даних", foodFooter:"Стартовий список для тестування — не медична порада.", regionLbl:"Виберіть свій регіон", regionUS:"США",
    regionCA:"Канада", regionAU:"Австралія", regionUK:"Велика Британія", regionFR:"Франція",
    regionDE:"Німеччина", regionES:"Іспанія", regionWorld:"Світ (всі інші місця)", scanBtn:"СКАНУВАТИ ШТРИХКОД",
    recallsBtn:"Відкликання продуктів", recallsDesc:"Попередження про відкликання їжі.", stillBtn:"Ще придатне?",
    allergiesBtn:"Алергії", scanNote:"Відскануйте штрихкод, введіть назву продукту або вставте інгредієнти. Відскановані штрихкоди перевіряються в реальному часі у безкоштовній базі Open Food Facts.",
    scanTitle:"Сканувати штрихкод", scanClose:"Закрити", barcodePh:"Введіть цифри штрихкоду…", barcodeGo:"Знайти",
    camOff:"Сканування камерою тут недоступне — введіть цифри штрихкоду.", lookingUp:"Пошук…", offName:"Відсканований продукт", offNoIng:"Для цього продукту в базі ще немає списку інгредієнтів — вставте інгредієнти з етикетки.",
    offNotFound:"Цього штрихкоду ще немає в базі — ми все ще додаємо продукти та косметику. Вставте інгредієнти з етикетки, щоб отримати оцінку, або спробуйте назву продукту.", nfPaste:"Вставити інгредієнти", nfName:"Пошук за назвою продукту", srcLabel:"Джерело:", offNotFoundStore:"Схоже, це штрихкод, надрукований магазином (свіжий прилавок / делікатеси), — таких немає в жодній базі продуктів. Перевірте надруковану етикетку або вставте її інгредієнти.", nutriScore:"Оцінка поживності", nutriScoreComputed:"Оцінка поживності (метод Nutri-Score)", catAdd:"Добавки та хімія", catSugar:"Доданий цукор",
    catFat:"Жири та обробка", iron:"Залізо", ironPerServing:"на порцію", ironPer100g:"на 100 г", calories:"Калорії", caloriesPerServing:"на порцію", caloriesPer100g:"на 100 г", caloriesDayShare:"≈ {p}% від 2 000 калорій на день", caloriesWholePackage:"Вся упаковка", caloriesServings:"порцій: {n}",
    ironDV:"{p}% денної норми", ironNone:"Залізо: не вказано для цього продукту", lvlLow:"НИЗЬКИЙ", lvlMed:"СЕРЕДНІЙ",
    lvlHigh:"ВИСОКИЙ", styleLbl:"Стиль",
    whoLbl:"Хто їсть?", nobody:"Ніхто", familyBtn:"Сім'я", familyTitle:"Сім'я",
    familyDesc:"До 3 осіб, зберігається лише на цьому пристрої. Виберіть алергени, яких має уникати кожна людина, потім натисніть її ім'я вгорі перед перевіркою їжі.", personLbl:"Особа", namePh:"Ім'я (наприклад, Тато)", watchLbl:"Стежити за цими алергенами:",
    listenBtn:"Слухати", shareBtn:"Поділитися", copied:"Скопійовано!", swapTitle:"Кращий вибір",
    forTxt:"Для {n}: містить {a}.", highSugar:"Багато цукру", highAdd:"Багато добавок", highFat:"Багато жиру",
    flaggedN:"Позначено інгредієнтів: {n}.", swapSoda:"Газована або звичайна вода — ті самі бульбашки, без цукру.", swapChips:"Звичайний попкорн, приготований удома, з дрібкою солі.",
    swapSugarGeneric:"Шукайте ту саму їжу без доданого цукру — перевіряйте на етикетці цукор, сиропи та соки.", swapAddGeneric:"Шукайте варіант із коротким списком інгредієнтів, які ви впізнаєте.", swapFatGeneric:"Шукайте варіант без частково гідрогенізованих олій та пальмової олії.",
    pastedLbl:"Етикетка їжі", tabHome:"Головна", tabFood:"Їжа", tabAllergy:"Алергія",
    prodPh:"Введіть назву продукту…", prodGo:"Перевірити", prodNote:"Пошук за назвою перевіряє вбудовані стартові продукти. Сканування штрихкодів шукають по всій базі Open Food Facts.", prodMiss:"Ще немає в тестовому наборі — вставте його інгредієнти нижче.",
    lookupPh:"Знайти інгредієнт…", lookupBtn:"Знайти", ingListTitle:"Інгредієнти в цій етикетці — натисніть один", flaggedWord:"Позначений",
    allergenWord:"Головний алерген", unknownWord:"Немає у стартовому словнику", allergenWhat:"Один із 9 головних харчових алергенів.",
    allergenReason:"Люди з алергією на {a} повинні уникати цього — це має бути вказано на етикетках продуктів.", unknownWhat:"Ще немає в нашому стартовому словнику.", unknownReason:"У нас ще немає картки для цього. Відсутність записаних занепокоєнь — не гарантія: у разі сумнівів перевірте офіційну етикетку.",
    acctTitle:"Обліковий запис", acctFreeNote:"Безкоштовний план — 3 безкоштовні сканування. Створіть безкоштовний обліковий запис, щоб почати 7-денний пробний Premium.", createAcct:"Створити безкоштовний обліковий запис", signInBtn:"Увійти",
    signOutBtn:"Вийти", upgradeBtn:"Покращити план", authCreateTitle:"Створіть безкоштовний обліковий запис", authSigninTitle:"Увійти",
    authDesc:"Безкоштовний обліковий запис починає 7-денний пробний Premium. Ваш пароль зберігається лише у вигляді зашифрованого хешу — ніколи відкритим текстом.", acctFirstNote:"Спочатку створіть безкоштовний обліковий запис — ваш план прив’яжеться до нього в момент оплати.", supportLine:"Питання або проблема з підпискою? Напишіть нам: scanthisitem@gmail.com", emailPh:"Адреса електронної пошти", passPh:"Пароль (8+ символів)", authGoCreate:"Створити обліковий запис",
    authGoSignin:"Увійти", authToSignin:"Уже маєте обліковий запис? Увійдіть", authToCreate:"Вперше тут? Створіть безкоштовний обліковий запис", planFree:"БЕЗКОШТОВНИЙ",
    planTrial:"ПРОБНИЙ", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Залишилося днів пробного Premium: {d}",
    planUntil:"План активний до {d}", premiumTitle:"Плани Scan This Item", premiumDesc:"Безкоштовний план дає 3 безкоштовні сканування. Платні плани знімають ліміт і додають велику історію, безлімітне обране та пошук за назвою по всій бібліотеці — а план Premium додає сканування косметики.", payOk:"Платіж підтверджено — ваш план тепер активний. Дякуємо!", payFail:"Ми ще не змогли підтвердити цей платіж. Якщо ви заплатили, він прив’яжеться, коли ви увійдете — або напишіть нам, і ми все владнаємо.", testBanner:"🧪 ТЕСТОВИЙ РЕЖИМ — каса є заглушкою, поки підключаються платежі. Жоден реальний платіж не стягується.", limitHit:"Ви використали свої 3 безкоштовні сканування — скануйте без ліміту з одним із планів нижче.", promoTitle:"Маєте код?", promoPh:"Введіть ваш код", promoBtn:"Застосувати код", promoOk:"Код застосовано — безлімітні сканування до {d}. Приємного сканування!", promoBad:"Цей код не працює — перевірте написання та спробуйте ще раз.", promoActive:"Ваш код активний — безлімітні сканування до {d}.", promoUsed:"Цей код уже використано — кожен подарунковий код працює лише один раз.", followUs:"Підписуйтесь на нас", updatesLink:"Новини", catBeauty:"Косметика", catBeer:"Пиво / Вино", cosmeticsTitle:"Косметика", beautyScore:"Оцінка косметики", beautyNoScore:"Немає оцінки", beautyDisclaimer:"Це інформація про склад, а не медична порада.", cosmeticsIng:"Інгредієнти (INCI)", cosmeticsLocked:"Сканування косметики входить до плану Premium ($20/рік).", cosmeticsNotFound:"Цього штрихкоду ще немає у безкоштовній базі Open Beauty Facts.", cosmeticsCoverage:"Пошук косметики охоплює обмежений набір продуктів із бази даних Open Beauty Facts та записів, які ми перевіряємо за фізичною етикеткою. Ми постійно додаємо нові — багато продуктів ще не внесено.", premiumCosmeticsNote:"Premium додає пошук косметики для обмеженого набору продуктів. Кожен запис про косметику ми перевіряємо за фізичною етикеткою та постійно додаємо нові — багато продуктів ще не внесено. Охоплення продуктів харчування — уся база даних.", refTitle:"Запрошуйте та отримуйте", refCount:"{x} з 10 — ще {n} друзів, і ваш безкоштовний рік відкриється", refOne:"{x} з 10 — ще 1 друг, і ваш безкоштовний рік відкриється", refDone:"Вдалося — ваш безкоштовний рік відкрито!", refUntil:"Безлімітні сканування до {d}", refYourLink:"Ваше посилання", refCopyLink:"Копіювати посилання", refShareInvite:"Поділіться своїм посиланням", refQrNote:"Або дайте другу відсканувати ваш код", refInviteText:"Я користуюся Scan This Item — скануйте будь-який штрихкод продуктів і дивіться, що у вашій їжі. Спробуйте безкоштовно за моїм посиланням: {link}", refShareScore:"Поділитися цим результатом", refScoreText:"Я відсканував {name} — {score}/100 у Scan This Item {link}", testBanner:"🧪 ТЕСТОВИЙ РЕЖИМ — каса є заглушкою, поки підключаються платежі. Жоден реальний платіж не стягується.", limitHit:"Ви використали свої 3 безкоштовні сканування — скануйте без ліміту з одним із планів нижче.", promoTitle:"Маєте код?", promoPh:"Введіть ваш код", promoBtn:"Застосувати код", promoOk:"Код застосовано — безлімітні сканування до {d}. Приємного сканування!", promoBad:"Цей код не працює — перевірте написання та спробуйте ще раз.", promoActive:"Ваш код активний — безлімітні сканування до {d}.",
    stdF1:"Пошук за назвою по всій бібліотеці", stdF2:"Історія до 300 сканувань", stdF3:"Безлімітне ★ обране", stdF4:"Потрібен інтернет",
    offF1:"Все зі Standard", offF2:"Сканування косметики — краса та догляд", offF3:"Повні списки інгредієнтів косметики", offF4:"З бази даних Open Beauty Facts", offF5:"Find My Beer & Wine — пошук пива та вина",
    getStandard:"Взяти Standard", getStandard6:"Взяти Standard — $6/6 місяців", getStandard12:"Взяти Standard — $10/рік", getPremium:"Взяти Premium — $20/рік", upgradePremium:"Покращити до Premium — $20/рік", currentPlanBtn:"Поточний план",
    rcptTitle:"Сканер чеків — доповнення", rcptBtn:"Скоро", rcptScanTitle:"Сканувати мій чек",
    rcptBadge:"НОВЕ — У ТЕСТУВАННІ", rcptScanDesc:"Сфотографуйте чек із магазину, і Scan This Item знайде кожну позицію на ньому одразу та покаже дані етикетки кожної позиції. Фото читається на вашому телефоні; воно ніколи не завантажується і не зберігається.", rcptScanBtn:"Сканувати мій чек", rcptCamBtn:"Зробити фото", rcptGalBtn:"Вибрати з моїх фото", rcptReading:"Читаємо ваш чек…",
    rcptChecking:"Перевіряємо позицій: {n}…", rcptNoItems:"Не вдалося прочитати позиції з цього фото. Спробуйте рівніші фото з хорошим світлом, щоб чек заповнював кадр. Ваше безкоштовне пробне сканування не було використано.", rcptSummary:"Перевірено позицій: {n} · потребують уваги: {k}", rcptNotMatched:"без збігів: {u}",
    rcptUnmatched:"Немає збігу — перевірте цю позицію самі", rcptRollup:"Для {n} — {a}: {list}", rcptMatchedAs:"Збіг: {n}", rcptHistName:"Чек — позицій: {n}",
    rcptDemoNote:"У вас є 1 безкоштовне пробне сканування чека — натисніть кнопку та виберіть фото чека.", rcptDemoUsed:"Ваше безкоштовне пробне сканування чека використано.", rcptGateAddon:"Сканування чеків — це доповнення за +$5/рік для учасників Standard і Premium. Воно з'явиться з повним випуском чеків — поки купити не можна.", rcptErr:"Щось пішло не так під час читання цього фото. Спробуйте ще раз.",
    checkoutStd:"Standard — $6 за 6 місяців або $10 за рік (тестовий режим)", checkoutPrm:"Premium — $20 за 12 місяців (тестовий режим)", checkoutUpg:"Покращення до Premium — $20 за 12 місяців (тестовий режим). У тестовому режимі перехід миттєвий і починає новий рік.", payTestBtn:"Оплатити — ТЕСТОВИЙ РЕЖИМ",
    ccNote:"Лише тестова каса — ця картка є публічною тестовою карткою Stripe. Нічого не стягується.", packTitle:"Офлайн-пакет", packDesc:"Вся бібліотека Scan This Item, збережена на цьому пристрої. Після завантаження перевірки штрихкодів працюють без інтернету.", packBtn:"Завантажити офлайн-пакет",
    packHave:"Офлайн-пакет на цьому пристрої: продуктів: {n} · оновлено {d}", packNone:"На цьому пристрої ще немає офлайн-пакета.", packLocked:"Офлайн-пакет входить до плану Premium ($20/рік).", packFail:"Завантаження не вдалося — перевірте з'єднання та спробуйте знову.",
    histCapFree:"Безкоштовний план зберігає ваші останні 25 сканувань і 5 ★ обраних.", histCapPremium:"Premium: історія до 300 сканувань, безлімітне ★ обране.", favCap:"Безкоштовний план зберігає 5 ★ обраних — Premium робить їх безлімітними.", prodMissPremium:"Пошук за назвою по всій бібліотеці — функція Premium; сканування штрихкодів залишається безкоштовним. Створіть безкоштовний обліковий запис, щоб спробувати Premium 7 днів.",
    libSearching:"Пошук по бібліотеці…", libNone:"У бібліотеці ще нічого не збігається з цією назвою — спробуйте штрихкод.", offOfflineMiss:"Ви офлайн, і цього штрихкоду немає у вашому офлайн-пакеті. Його буде перевірено в реальному часі, коли ви знову будете онлайн." },
  ar: { backToSignin:"العودة إلى تسجيل الدخول", confirmPwLbl:"تأكيد كلمة المرور الجديدة", errInvalidEmail:"يبدو أن عنوان البريد الإلكتروني هذا غير صحيح.", errOrigin:"تم حظر هذا الطلب. افتح scanthisitem.com مباشرة وحاول مرة أخرى.", errRateLimited:"محاولات كثيرة جدًا — انتظر بضع دقائق وحاول مرة أخرى.", errServer:"حدث خطأ من جانبنا — يرجى المحاولة مرة أخرى بعد قليل.", forgotPw:"هل نسيت كلمة المرور؟", newPwLbl:"كلمة المرور الجديدة", pwHint:"يجب أن تتكون كلمات المرور من 8 أحرف على الأقل.", resetGo:"حفظ كلمة المرور الجديدة", resetInvalid:"رابط إعادة التعيين هذا غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا من صفحة تسجيل الدخول.", resetManual:"لم يتم إعداد إرسال البريد بعد، لذا لم يتم إرسال أي رابط. راسلنا على scanthisitem@gmail.com وسنعيد تعيين كلمة المرور يدويًا.", resetMismatch:"كلمتا المرور غير متطابقتين.", resetPrompt:"أدخل البريد الإلكتروني لحسابك وسنرسل إليك رابطًا لإعادة تعيين كلمة المرور.", resetSend:"أرسل رابط إعادة التعيين إلى بريدي", resetSent:"إذا كان لهذا البريد حساب، فإن رابط إعادة التعيين في الطريق إليك. إذا لم يصل أي بريد خلال بضع دقائق، تحقق من الرسائل غير المرغوب فيها أو راسلنا على scanthisitem@gmail.com لإعادة تعيين يدوية.", resetSuccess:"تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.", resetTitle:"إعادة تعيين كلمة المرور", basisNote:"استنادًا إلى بيانات ملصق هذا المنتج — المكونات والمواد المسببة للحساسية المعلنة.", sourceLbl:"المصدر", saferEnd:"علامات أقل", riskEnd:"علامات أكثر", noAllergens:"لا توجد مواد مسببة للحساسية معلنة في بيانات ملصق هذا المنتج.", stillDesc:"انتهت صلاحيته — كم يدوم بعد ذلك؟", swapCandy:"فاكهة طازجة — تفاحة أو موزة أو حفنة من التوت.", swapChoc:"توت طازج أو شرائح تفاح مع رشة قرفة.", okWord:"غير مُعلَّم", okReason:"لا شيء في قائمة العلامات لدينا يطابق هذا المكون.", howLink:"كيف نتحقق", whatsLink:"ما الذي يوجد في طعامك؟", title:"Scan This Item", moreWays:"طرق أخرى للتحقق", subsBtn:"الاشتراك", headline:"Food Label Scanner", subtitle:"يمسح Scan This Item الرمز الشريطي ويجيب بكلمات بسيطة.", language:"اللغة",
    histTitle:"سجل المسح", histNote:"محفوظ على هذا الجهاز فقط. اضغط ★ للاحتفاظ بمفضّل — اضغط على عنصر لفحصه من جديد.", histEmpty:"لا عمليات مسح بعد. امسح رمزًا شريطيًا وسيظهر هنا.", histClear:"مسح السجل (يبقي ★ المفضلة)",
    foodTitle:"محلّل الطعام", foodDesc:"ما الذي يوجد حقًا في هذه الملصقة؟", dairyNote:"هل تفحص طعامك الخاص بحثًا عن منتجات الألبان أو مسببات الحساسية؟", foodPh:"الصق قائمة المكونات من أي ملصق طعام…",
    sampleCandy:"جرّب: حلوى", sampleSoda:"جرّب: مشروب غازي", sampleYogurt:"جرّب: زبادي طبيعي", analyze:"حلّل",
    clean:"نظيف", some:"بعض التنبيهات", many:"تنبيهات كثيرة", flagsTitle:"المكونات المعلَّمة",
    allergensTitle:"مسببات الحساسية الموجودة", sugarsLine:"أسماء السكر المضاف الموجودة", noFlags:"لم يتم العثور على أي شيء من قائمة التنبيهات لدينا في هذا الملصق.", allergensIncomplete:"غير مذكور في سجل قاعدة البيانات هذا", foodFooter:"قائمة بداية للاختبار — ليست نصيحة طبية.", regionLbl:"اختر منطقتك", regionUS:"الولايات المتحدة",
    regionCA:"كندا", regionAU:"أستراليا", regionUK:"المملكة المتحدة", regionFR:"فرنسا",
    regionDE:"ألمانيا", regionES:"إسبانيا", regionWorld:"العالم (كل الأماكن الأخرى)", scanBtn:"امسح الرمز الشريطي",
    recallsBtn:"عمليات السحب", recallsDesc:"تنبيهات سحب الطعام.", stillBtn:"هل ما زال صالحًا؟",
    allergiesBtn:"الحساسية", scanNote:"امسح رمزًا شريطيًا، أو اكتب اسم منتج، أو الصق المكونات. تُبحث الرموز الممسوحة مباشرة في قاعدة Open Food Facts المجانية.",
    scanTitle:"امسح رمزًا شريطيًا", scanClose:"إغلاق", barcodePh:"اكتب أرقام الرمز الشريطي…", barcodeGo:"ابحث",
    camOff:"المسح بالكاميرا غير متاح هنا — اكتب أرقام الرمز الشريطي بدلاً من ذلك.", lookingUp:"جارٍ البحث…", offName:"المنتج الممسوح", offNoIng:"لا توجد قائمة مكونات في قاعدة البيانات لهذا المنتج بعد — الصق المكونات من الملصق بدلاً من ذلك.",
    offNotFound:"هذا الرمز ليس في قاعدة البيانات بعد — ما زلنا نضيف الأطعمة ومستحضرات التجميل. الصق المكونات من الملصق للحصول على درجة، أو جرّب اسم المنتج.", nfPaste:"الصق المكونات", nfName:"ابحث باسم المنتج", srcLabel:"المصدر:", offNotFoundStore:"يبدو أن هذا رمز مطبوع من المتجر (قسم الأطعمة الطازجة / الأطعمة الجاهزة) — وهي ليست موجودة في أي قاعدة بيانات منتجات. تحقق من الملصق المطبوع، أو الصق مكوناته بدلاً من ذلك.", nutriScore:"درجة التغذية", nutriScoreComputed:"درجة التغذية (طريقة Nutri-Score)", catAdd:"المواد المضافة والكيماويات", catSugar:"السكريات المضافة",
    catFat:"الدهون والمعالجة", iron:"الحديد", ironPerServing:"لكل حصة", ironPer100g:"لكل 100 غ", calories:"السعرات الحرارية", caloriesPerServing:"لكل حصة", caloriesPer100g:"لكل 100 غ", caloriesDayShare:"≈ {p}% من 2,000 سعرة حرارية في اليوم", caloriesWholePackage:"العبوة كاملة", caloriesServings:"عدد الحصص: {n}",
    ironDV:"{p}% من القيمة اليومية", ironNone:"الحديد: غير مذكور لهذا المنتج", lvlLow:"منخفض", lvlMed:"متوسط",
    lvlHigh:"مرتفع", styleLbl:"النمط",
    whoLbl:"من سيأكل؟", nobody:"لا أحد", familyBtn:"العائلة", familyTitle:"العائلة",
    familyDesc:"حتى 3 أشخاص، محفوظة على هذا الجهاز فقط. اختر مسببات الحساسية التي يجب على كل شخص تجنبها، ثم اضغط على اسمه في الأعلى قبل فحص أي طعام.", personLbl:"الشخص", namePh:"الاسم (مثال: أبي)", watchLbl:"انتبه إلى مسببات الحساسية هذه:",
    listenBtn:"استمع", shareBtn:"شارك", copied:"تم النسخ!", swapTitle:"خيار أفضل",
    forTxt:"لـ{n}: يحتوي على {a}.", highSugar:"سكر مرتفع", highAdd:"مواد مضافة كثيرة", highFat:"دهون مرتفعة",
    flaggedN:"تم تعليم {n} من المكونات.", swapSoda:"ماء غازي أو ماء عادي — نفس الفوران، بدون السكر.", swapChips:"فشار عادي مصنوع في المنزل مع رشة ملح.",
    swapSugarGeneric:"ابحث عن نفس الطعام بدون سكر مضاف — تحقق في الملصق من السكر والشرابات والعصائر.", swapAddGeneric:"ابحث عن نسخة بقائمة مكونات قصيرة تعرفها.", swapFatGeneric:"ابحث عن نسخة بدون زيوت مهدرجة جزئيًا أو زيت النخيل.",
    pastedLbl:"ملصق الطعام", tabHome:"الرئيسية", tabFood:"الطعام", tabAllergy:"الحساسية",
    prodPh:"اكتب اسم منتج…", prodGo:"افحص", prodNote:"يتحقق البحث بالاسم من المنتجات الأولى المدمجة. عمليات مسح الرمز تبحث في قاعدة Open Food Facts كلها.", prodMiss:"ليس في مجموعة الاختبار بعد — الصق مكوناته أدناه بدلاً من ذلك.",
    lookupPh:"ابحث عن مكوّن…", lookupBtn:"ابحث", ingListTitle:"المكونات في هذا الملصق — اضغط على واحد", flaggedWord:"معلَّم",
    allergenWord:"مسبب حساسية رئيسي", unknownWord:"ليس في قاموس البداية", allergenWhat:"أحد مسببات الحساسية الغذائية التسعة الرئيسية.",
    allergenReason:"يجب على الأشخاص الذين لديهم حساسية من {a} تجنبه — يجب ذكره على ملصقات الطعام.", unknownWhat:"ليس في قاموس البداية لدينا بعد.", unknownReason:"ليست لدينا بطاقة لهذا بعد. عدم وجود قلق مسجل ليس ضمانًا — تحقق من الملصق الرسمي إذا لم تكن متأكدًا.",
    acctTitle:"الحساب", acctFreeNote:"الخطة المجانية — 3 عمليات مسح مجانية. أنشئ حسابًا مجانيًا لبدء تجربة Premium لمدة 7 أيام.", createAcct:"إنشاء حساب مجاني", signInBtn:"تسجيل الدخول",
    signOutBtn:"تسجيل الخروج", upgradeBtn:"الترقية", authCreateTitle:"أنشئ حسابك المجاني", authSigninTitle:"تسجيل الدخول",
    authDesc:"يبدأ الحساب المجاني تجربة Premium لمدة 7 أيام. تُحفظ كلمة المرور الخاصة بك فقط كرمز مشفر — وليس كنص عادي أبدًا.", acctFirstNote:"أنشئ حسابك المجاني أولاً — سيتم ربط خطتك به لحظة الدفع.", supportLine:"أسئلة أو مشكلة في اشتراكك؟ راسلنا عبر البريد: scanthisitem@gmail.com", emailPh:"عنوان البريد الإلكتروني", passPh:"كلمة المرور (8+ أحرف)", authGoCreate:"إنشاء الحساب",
    authGoSignin:"تسجيل الدخول", authToSignin:"لديك حساب بالفعل؟ سجّل الدخول", authToCreate:"جديد هنا؟ أنشئ حسابًا مجانيًا", planFree:"مجاني",
    planTrial:"تجربة", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"تبقى لك {d} يوم (أيام) من تجربة Premium",
    planUntil:"الخطة نشطة حتى {d}", premiumTitle:"خطط Scan This Item", premiumDesc:"تمنحك الخطة المجانية 3 عمليات مسح مجانية. تزيل الخطط المدفوعة الحد وتضيف السجل الكبير والمفضلة غير المحدودة والبحث بالاسم في المكتبة كلها — وخطة Premium تضيف مسح مستحضرات التجميل.", payOk:"تم تأكيد الدفع — خطتك نشطة الآن. شكرًا لك!", payFail:"لم نتمكن من تأكيد هذا الدفع بعد. إذا دفعت، سيتم ربطه عند تسجيل الدخول — أو راسلنا وسنحل الأمر.", testBanner:"🧪 وضع الاختبار — الدفع مجرد عنصر نائب أثناء توصيل المدفوعات. لا يتم أخذ أي دفعة حقيقية.", limitHit:"لقد استخدمت عمليات المسح المجانية الثلاث — امسح بلا حد مع إحدى الخطط أدناه.", promoTitle:"هل لديك رمز؟", promoPh:"أدخل الرمز الخاص بك", promoBtn:"استخدم الرمز", promoOk:"تم تطبيق الرمز — مسح غير محدود حتى {d}. مسحًا سعيدًا!", promoBad:"هذا الرمز لا يعمل — تحقق من الإملاء وحاول مرة أخرى.", promoActive:"الرمز الخاص بك نشط — مسح غير محدود حتى {d}.", promoUsed:"تم استخدام هذا الرمز بالفعل — كل رمز هدية يعمل مرة واحدة فقط.", followUs:"تابعنا", updatesLink:"التحديثات", catBeauty:"مستحضرات التجميل", catBeer:"بيرة / نبيذ", cosmeticsTitle:"مستحضرات التجميل", beautyScore:"درجة الجمال", beautyNoScore:"لا توجد درجة", beautyDisclaimer:"هذه معلومات عن المكونات، وليست نصيحة طبية.", cosmeticsIng:"المكونات (INCI)", cosmeticsLocked:"مسح مستحضرات التجميل يأتي مع خطة Premium ($20/سنة).", cosmeticsNotFound:"هذا الرمز ليس موجودًا بعد في قاعدة بيانات Open Beauty Facts المجانية.", cosmeticsCoverage:"يغطي البحث عن مستحضرات التجميل مجموعة محدودة من المنتجات، مأخوذة من قاعدة بيانات Open Beauty Facts ومن سجلات نتحقق منها من الملصق الفعلي. نضيف سجلات جديدة باستمرار — العديد من المنتجات غير مدرجة بعد.", premiumCosmeticsNote:"يضيف Premium البحث عن مستحضرات التجميل لمجموعة محدودة من المنتجات. نتحقق من كل سجل تجميل من الملصق الفعلي ونضيف سجلات جديدة باستمرار — العديد من المنتجات غير مدرجة بعد. تغطية الأغذية هي قاعدة البيانات الكاملة.", refTitle:"ادعُ واربح", refCount:"{x} من 10 — {n} أصدقاء آخرون وسيتم فتح سنتك المجانية", refOne:"{x} من 10 — صديق واحد آخر وسيتم فتح سنتك المجانية", refDone:"لقد فعلتها — سنتك المجانية مفتوحة!", refUntil:"مسح غير محدود حتى {d}", refYourLink:"رابطك", refCopyLink:"نسخ الرابط", refShareInvite:"شارك رابطك", refQrNote:"أو دع صديقًا يمسح رمزك", refInviteText:"أستخدم Scan This Item — امسح أي رمز شريطي للبقالة وشاهد ما في طعامك. جرّبه مجانًا برابطي: {link}", refShareScore:"شارك هذه النتيجة", refScoreText:"لقد مسحت {name} — {score}/100 على Scan This Item {link}", testBanner:"🧪 وضع الاختبار — الدفع مجرد عنصر نائب أثناء توصيل المدفوعات. لا يتم أخذ أي دفعة حقيقية.", limitHit:"لقد استخدمت عمليات المسح المجانية الثلاث — امسح بلا حد مع إحدى الخطط أدناه.", promoTitle:"هل لديك رمز؟", promoPh:"أدخل الرمز الخاص بك", promoBtn:"استخدم الرمز", promoOk:"تم تطبيق الرمز — مسح غير محدود حتى {d}. مسحًا سعيدًا!", promoBad:"هذا الرمز لا يعمل — تحقق من الإملاء وحاول مرة أخرى.", promoActive:"الرمز الخاص بك نشط — مسح غير محدود حتى {d}.",
    stdF1:"البحث بالاسم في المكتبة كلها", stdF2:"سجل حتى 300 عملية مسح", stdF3:"★ مفضلة غير محدودة", stdF4:"يحتاج إلى إنترنت",
    offF1:"كل ما في Standard", offF2:"مسح مستحضرات التجميل — الجمال والعناية الشخصية", offF3:"قوائم كاملة بمكونات مستحضرات التجميل", offF4:"من قاعدة بيانات Open Beauty Facts", offF5:"Find My Beer & Wine — البحث عن البيرة والنبيذ",
    getStandard:"احصل على Standard", getStandard6:"احصل على Standard — $6/6 أشهر", getStandard12:"احصل على Standard — $10/سنة", getPremium:"احصل على Premium — $20/سنة", upgradePremium:"الترقية إلى Premium — $20/سنة", currentPlanBtn:"الخطة الحالية",
    rcptTitle:"ماسح الإيصالات — إضافة", rcptBtn:"قريبًا", rcptScanTitle:"امسح إيصالي",
    rcptBadge:"جديد — قيد الاختبار", rcptScanDesc:"التقط صورة لإيصال التسوق الخاص بك وسيقوم Scan This Item بالبحث عن كل عنصر عليه دفعة واحدة ويعرض بيانات ملصق كل عنصر. تُقرأ الصورة على هاتفك؛ لا يتم رفعها أو حفظها أبدًا.", rcptScanBtn:"امسح إيصالي", rcptCamBtn:"التقط صورة", rcptGalBtn:"اختر من صوري", rcptReading:"جارٍ قراءة إيصالك…",
    rcptChecking:"جارٍ فحص {n} عنصرًا…", rcptNoItems:"تعذرت قراءة أي عناصر من تلك الصورة. جرّب صورة أكثر استواءً بإضاءة جيدة والإيصال يملأ الإطار. لم يتم استخدام المسح التجريبي المجاني الخاص بك.", rcptSummary:"تم فحص {n} عنصرًا · {k} يحتاج إلى نظرة", rcptNotMatched:"{u} لم تتم مطابقتها",
    rcptUnmatched:"لم تتم المطابقة — تحقق من هذا بنفسك", rcptRollup:"لـ{n} — {a}: {list}", rcptMatchedAs:"المطابق: {n}", rcptHistName:"إيصال — {n} عنصرًا",
    rcptDemoNote:"لديك مسح إيصال تجريبي مجاني واحد — اضغط الزر واختر صورة الإيصال.", rcptDemoUsed:"تم استخدام مسح الإيصال التجريبي المجاني الخاص بك.", rcptGateAddon:"مسح الإيصالات هو إضافة +$5/سنة لأعضاء Standard وPremium. يأتي مع الإطلاق الكامل للإيصالات — غير قابل للشراء بعد.", rcptErr:"حدث خطأ أثناء قراءة تلك الصورة. حاول مرة أخرى.",
    checkoutStd:"Standard — $6 لمدة 6 أشهر أو $10 لمدة سنة (وضع الاختبار)", checkoutPrm:"Premium — $20 لمدة 12 شهرًا (وضع الاختبار)", checkoutUpg:"الترقية إلى Premium — $20 لمدة 12 شهرًا (وضع الاختبار). في وضع الاختبار يكون التبديل فوريًا ويبدأ عامًا جديدًا.", payTestBtn:"ادفع — وضع الاختبار",
    ccNote:"دفع اختباري فقط — هذه البطاقة هي بطاقة الاختبار العامة من Stripe. لا يتم فرض أي رسوم.", packTitle:"حزمة عدم الاتصال", packDesc:"مكتبة Scan This Item كلها، محفوظة على هذا الجهاز. بمجرد تنزيلها، تعمل عمليات فحص الرمز بدون إنترنت على الإطلاق.", packBtn:"تنزيل حزمة عدم الاتصال",
    packHave:"حزمة عدم الاتصال على هذا الجهاز: {n} منتجًا · تم التحديث في {d}", packNone:"لا توجد حزمة عدم اتصال على هذا الجهاز بعد.", packLocked:"تأتي حزمة عدم الاتصال مع خطة Premium ($20/سنة).", packFail:"فشل التنزيل — تحقق من اتصالك وحاول مرة أخرى.",
    histCapFree:"تحتفظ الخطة المجانية بآخر 25 عملية مسح و5 ★ مفضلة.", histCapPremium:"Premium: سجل حتى 300 عملية مسح، ★ مفضلة غير محدودة.", favCap:"تحتفظ الخطة المجانية بـ5 ★ مفضلة — Premium يجعلها غير محدودة.", prodMissPremium:"البحث بالاسم في المكتبة كلها ميزة Premium — يبقى مسح الرمز مجانيًا. أنشئ حسابًا مجانيًا لتجربة Premium لمدة 7 أيام.",
    libSearching:"جارٍ البحث في المكتبة…", libNone:"لا شيء في المكتبة يطابق هذا الاسم بعد — جرّب الرمز الشريطي بدلاً من ذلك.", offOfflineMiss:"أنت غير متصل وهذا الرمز ليس في حزمة عدم الاتصال الخاصة بك. سيتم فحصه مباشرة عندما تعود إلى الاتصال." },
  hi: { backToSignin:"साइन इन पर वापस जाएँ", confirmPwLbl:"नए पासवर्ड की पुष्टि करें", errInvalidEmail:"यह ईमेल पता सही नहीं लग रहा।", errOrigin:"यह अनुरोध रोका गया। scanthisitem.com को सीधे खोलकर फिर कोशिश करें।", errRateLimited:"बहुत ज़्यादा कोशिशें — कुछ मिनट रुककर फिर कोशिश करें।", errServer:"हमारी तरफ़ से कुछ गड़बड़ हुई — कृपया थोड़ी देर बाद फिर कोशिश करें।", forgotPw:"पासवर्ड भूल गए?", newPwLbl:"नया पासवर्ड", pwHint:"पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।", resetGo:"नया पासवर्ड सहेजें", resetInvalid:"यह रीसेट लिंक अमान्य है या समाप्त हो गया है। साइन-इन पेज से नया लिंक माँगें।", resetManual:"ईमेल भेजना अभी सेट नहीं है, इसलिए कोई लिंक नहीं भेजा गया। scanthisitem@gmail.com पर लिखें और हम आपका पासवर्ड हाथ से रीसेट कर देंगे।", resetMismatch:"दोनों पासवर्ड मेल नहीं खाते।", resetPrompt:"अपने खाते का ईमेल लिखें और हम आपको पासवर्ड रीसेट करने का लिंक भेजेंगे।", resetSend:"रीसेट लिंक ईमेल करें", resetSent:"अगर उस ईमेल पर खाता है, तो रीसेट लिंक भेजा जा रहा है। अगर कुछ मिनटों में कोई ईमेल न आए, तो स्पैम देखें या मैन्युअल रीसेट के लिए scanthisitem@gmail.com पर लिखें।", resetSuccess:"आपका पासवर्ड बदल गया है। अपने नए पासवर्ड से साइन इन करें।", resetTitle:"अपना पासवर्ड रीसेट करें", basisNote:"इस उत्पाद के लेबल डेटा के आधार पर — सामग्री और घोषित एलर्जेन।", sourceLbl:"स्रोत", saferEnd:"कम चिह्न", riskEnd:"अधिक चिह्न", noAllergens:"इस उत्पाद के लेबल डेटा में कोई एलर्जेन घोषित नहीं है।", stillDesc:"तारीख़ निकल गई — यह कितने समय तक ठीक रहता है?", swapCandy:"ताज़े फल — एक सेब, एक केला या मुट्ठी भर बेरी।", swapChoc:"ताज़ी बेरी या चुटकी भर दालचीनी के साथ सेब के टुकड़े।", okWord:"चिह्नित नहीं", okReason:"हमारी चिह्न सूची में कुछ भी इस सामग्री से मेल नहीं खाता।", howLink:"हम कैसे जाँचते हैं", whatsLink:"आपके खाने में क्या है?", title:"Scan This Item", moreWays:"जाँचने के और तरीके", subsBtn:"सदस्यता", headline:"Food Label Scanner", subtitle:"Scan This Item बारकोड स्कैन करता है और आसान शब्दों में जवाब देता है।", language:"भाषा",
    histTitle:"स्कैन इतिहास", histNote:"केवल इसी डिवाइस पर सहेजा गया। पसंदीदा रखने के लिए ★ दबाएँ — किसी आइटम को फिर से जाँचने के लिए उस पर दबाएँ।", histEmpty:"अभी तक कोई स्कैन नहीं। बारकोड स्कैन करें और वह यहाँ दिखेगा।", histClear:"इतिहास साफ़ करें (★ पसंदीदा बने रहते हैं)",
    foodTitle:"खाना विश्लेषक", foodDesc:"इस लेबल में असल में क्या है?", dairyNote:"अपने खाने में डेयरी या एलर्जेन जाँच रहे हैं?", foodPh:"किसी भी खाने के लेबल की सामग्री सूची चिपकाएँ…",
    sampleCandy:"आज़माएँ: कैंडी", sampleSoda:"आज़माएँ: सोडा", sampleYogurt:"आज़माएँ: सादा दही", analyze:"विश्लेषण करें",
    clean:"साफ़", some:"कुछ चेतावनियाँ", many:"बहुत सी चेतावनियाँ", flagsTitle:"चिह्नित सामग्री",
    allergensTitle:"मिले एलर्जेन", sugarsLine:"मिली हुई अतिरिक्त चीनी के नाम", noFlags:"इस लेबल में हमारी चेतावनी सूची की कोई चीज़ नहीं मिली।", allergensIncomplete:"इस डेटाबेस रिकॉर्ड में नहीं दिया गया है", foodFooter:"जाँच के लिए शुरुआती सूची — यह चिकित्सा सलाह नहीं है।", regionLbl:"अपना क्षेत्र चुनें", regionUS:"संयुक्त राज्य अमेरिका",
    regionCA:"कनाडा", regionAU:"ऑस्ट्रेलिया", regionUK:"यूनाइटेड किंगडम", regionFR:"फ़्रांस",
    regionDE:"जर्मनी", regionES:"स्पेन", regionWorld:"दुनिया (हर दूसरी जगह)", scanBtn:"बारकोड स्कैन करें",
    recallsBtn:"वापसी चेतावनियाँ", recallsDesc:"खाना वापस बुलाने की चेतावनियाँ।", stillBtn:"क्या अभी भी अच्छा है?",
    allergiesBtn:"एलर्जी", scanNote:"बारकोड स्कैन करें, उत्पाद का नाम लिखें, या सामग्री चिपकाएँ। स्कैन किए गए बारकोड मुफ़्त Open Food Facts डेटाबेस में लाइव खोजे जाते हैं।",
    scanTitle:"बारकोड स्कैन करें", scanClose:"बंद करें", barcodePh:"बारकोड के नंबर लिखें…", barcodeGo:"खोजें",
    camOff:"यहाँ कैमरा स्कैन उपलब्ध नहीं है — बारकोड के नंबर लिखें।", lookingUp:"खोज रहे हैं…", offName:"स्कैन किया गया उत्पाद", offNoIng:"इस उत्पाद के लिए डेटाबेस में अभी सामग्री सूची नहीं है — लेबल की सामग्री चिपकाएँ।",
    offNotFound:"वह बारकोड अभी डेटाबेस में नहीं है — हम अभी भी खाद्य और सौंदर्य उत्पाद जोड़ रहे हैं। स्कोर पाने के लिए लेबल से सामग्री चिपकाएँ, या उत्पाद का नाम आज़माएँ।", nfPaste:"सामग्री चिपकाएँ", nfName:"उत्पाद के नाम से खोजें", srcLabel:"स्रोत:", offNotFoundStore:"यह दुकान का छापा हुआ बारकोड लगता है (ताज़ा काउंटर / डेली सामान) — वे किसी उत्पाद डेटाबेस में नहीं होते। छपे हुए लेबल को जाँचें, या उसकी सामग्री चिपकाएँ।", nutriScore:"पोषण स्कोर", nutriScoreComputed:"पोषण स्कोर (Nutri-Score विधि)", catAdd:"मिलावट और रसायन", catSugar:"अतिरिक्त चीनी",
    catFat:"वसा और प्रसंस्करण", iron:"आयरन", ironPerServing:"प्रति सर्विंग", ironPer100g:"प्रति 100 ग्राम", calories:"कैलोरी", caloriesPerServing:"प्रति सर्विंग", caloriesPer100g:"प्रति 100 ग्राम", caloriesDayShare:"≈ 2,000 कैलोरी वाले दिन का {p}%", caloriesWholePackage:"पूरा पैकेट", caloriesServings:"{n} सर्विंग",
    ironDV:"दैनिक मान का {p}%", ironNone:"आयरन: इस उत्पाद के लिए नहीं दिया गया", lvlLow:"कम", lvlMed:"मध्यम",
    lvlHigh:"ज़्यादा", styleLbl:"शैली",
    whoLbl:"कौन खा रहा है?", nobody:"कोई नहीं", familyBtn:"परिवार", familyTitle:"परिवार",
    familyDesc:"अधिकतम 3 लोग, केवल इसी डिवाइस पर सहेजा गया। हर व्यक्ति को किन एलर्जेन से बचना है, वे चुनें, फिर खाना जाँचने से पहले ऊपर उनके नाम पर दबाएँ।", personLbl:"व्यक्ति", namePh:"नाम (जैसे पापा)", watchLbl:"इन एलर्जेन पर ध्यान दें:",
    listenBtn:"सुनें", shareBtn:"साझा करें", copied:"कॉपी हो गया!", swapTitle:"बेहतर विकल्प",
    forTxt:"{n} के लिए: इसमें {a} है।", highSugar:"ज़्यादा चीनी", highAdd:"ज़्यादा मिलावट", highFat:"ज़्यादा वसा",
    flaggedN:"{n} सामग्री चिह्नित की गईं।", swapSoda:"सोडा वॉटर या सादा पानी — वही बुलबुले, बिना चीनी के।", swapChips:"एक चुटकी नमक के साथ सादा घर का बना पॉपकॉर्न।",
    swapSugarGeneric:"वही खाना बिना अतिरिक्त चीनी के खोजें — लेबल पर चीनी, सिरप और जूस जाँचें।", swapAddGeneric:"ऐसा संस्करण खोजें जिसकी सामग्री सूची छोटी हो और आप उसे पहचानते हों।", swapFatGeneric:"ऐसा संस्करण खोजें जिसमें आंशिक हाइड्रोजनीकृत तेल या ताड़ का तेल न हो।",
    pastedLbl:"खाने का लेबल", tabHome:"होम", tabFood:"खाना", tabAllergy:"एलर्जी",
    prodPh:"उत्पाद का नाम लिखें…", prodGo:"जाँचें", prodNote:"नाम खोज शुरुआती उत्पादों को जाँचती है। बारकोड स्कैन पूरे Open Food Facts डेटाबेस में खोजते हैं।", prodMiss:"जाँच सेट में अभी नहीं है — इसके बजाय नीचे इसकी सामग्री चिपकाएँ।",
    lookupPh:"कोई सामग्री खोजें…", lookupBtn:"खोजें", ingListTitle:"इस लेबल की सामग्री — किसी एक पर दबाएँ", flaggedWord:"चिह्नित",
    allergenWord:"बड़ा एलर्जेन", unknownWord:"शुरुआती शब्दकोश में नहीं", allergenWhat:"9 बड़े खाद्य एलर्जेन में से एक।",
    allergenReason:"जिन लोगों को {a} से एलर्जी है, उन्हें इससे बचना चाहिए — इसे खाने के लेबल पर बताना ज़रूरी है।", unknownWhat:"हमारे शुरुआती शब्दकोश में अभी नहीं है।", unknownReason:"हमारे पास अभी इसके लिए कार्ड नहीं है। कोई दर्ज चिंता न होना गारंटी नहीं है — अगर संदेह हो तो आधिकारिक लेबल जाँचें।",
    acctTitle:"खाता", acctFreeNote:"मुफ़्त योजना — 3 मुफ़्त स्कैन। 7 दिन का Premium परीक्षण शुरू करने के लिए मुफ़्त खाता बनाएँ।", createAcct:"मुफ़्त खाता बनाएँ", signInBtn:"साइन इन करें",
    signOutBtn:"साइन आउट करें", upgradeBtn:"अपग्रेड करें", authCreateTitle:"अपना मुफ़्त खाता बनाएँ", authSigninTitle:"साइन इन करें",
    authDesc:"मुफ़्त खाता 7 दिन का Premium परीक्षण शुरू करता है। आपका पासवर्ड केवल उलझे हुए कोड के रूप में सहेजा जाता है — कभी साफ़ अक्षरों में नहीं।", acctFirstNote:"पहले अपना मुफ़्त खाता बनाएँ — भुगतान करते ही आपकी योजना उससे जुड़ जाएगी।", supportLine:"प्रश्न हैं या आपकी सदस्यता में कोई समस्या है? हमें ईमेल करें: scanthisitem@gmail.com", emailPh:"ईमेल पता", passPh:"पासवर्ड (8+ अक्षर)", authGoCreate:"खाता बनाएँ",
    authGoSignin:"साइन इन करें", authToSignin:"पहले से खाता है? साइन इन करें", authToCreate:"यहाँ नए हैं? मुफ़्त खाता बनाएँ", planFree:"मुफ़्त",
    planTrial:"परीक्षण", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"आपके Premium परीक्षण के {d} दिन बचे हैं",
    planUntil:"योजना {d} तक सक्रिय", premiumTitle:"Scan This Item योजनाएँ", premiumDesc:"मुफ़्त योजना आपको 3 मुफ़्त स्कैन देती है। सशुल्क योजनाएँ सीमा हटाती हैं और बड़ा इतिहास, असीमित पसंदीदा और पूरी लाइब्रेरी में नाम खोज जोड़ती हैं — और Premium योजना कॉस्मेटिक स्कैनिंग जोड़ती है।", payOk:"भुगतान की पुष्टि हो गई — आपकी योजना अब सक्रिय है। धन्यवाद!", payFail:"हम अभी उस भुगतान की पुष्टि नहीं कर सके। अगर आपने भुगतान किया है, तो साइन इन करने पर यह जुड़ जाएगा — या हमसे संपर्क करें, हम ठीक कर देंगे।", testBanner:"🧪 जाँच मोड — भुगतान जुड़ने तक भुगतान एक अस्थायी जगह है। कोई असली भुगतान नहीं लिया जाता।", limitHit:"आपने अपने 3 मुफ़्त स्कैन इस्तेमाल कर लिए — नीचे दी गई किसी योजना के साथ बिना सीमा स्कैन करें।", promoTitle:"क्या आपके पास कोड है?", promoPh:"अपना कोड लिखें", promoBtn:"कोड लागू करें", promoOk:"कोड लागू हो गया — {d} तक असीमित स्कैन। खुश स्कैनिंग!", promoBad:"यह कोड काम नहीं करता — वर्तनी जाँचकर फिर कोशिश करें।", promoActive:"आपका कोड सक्रिय है — {d} तक असीमित स्कैन।", promoUsed:"यह कोड पहले ही इस्तेमाल हो चुका है — हर उपहार कोड केवल एक बार काम करता है।", followUs:"हमें फ़ॉलो करें", updatesLink:"अपडेट", catBeauty:"कॉस्मेटिक्स", catBeer:"बीयर / वाइन", cosmeticsTitle:"कॉस्मेटिक्स", beautyScore:"ब्यूटी स्कोर", beautyNoScore:"कोई स्कोर नहीं", beautyDisclaimer:"यह सामग्री की जानकारी है, चिकित्सा सलाह नहीं।", cosmeticsIng:"सामग्री (INCI)", cosmeticsLocked:"कॉस्मेटिक स्कैनिंग Premium योजना ($20/साल) के साथ आती है।", cosmeticsNotFound:"वह बारकोड अभी मुफ़्त Open Beauty Facts डेटाबेस में नहीं है।", cosmeticsCoverage:"कॉस्मेटिक्स खोज उत्पादों के एक सीमित सेट को कवर करती है, जो Open Beauty Facts डेटाबेस से और उन रिकॉर्ड से लिए गए हैं जिन्हें हम भौतिक लेबल से सत्यापित करते हैं। हम लगातार नए जोड़ते हैं — कई उत्पाद अभी सूचीबद्ध नहीं हैं।", premiumCosmeticsNote:"Premium सीमित उत्पादों के सेट के लिए कॉस्मेटिक्स खोज जोड़ता है। हम हर कॉस्मेटिक्स रिकॉर्ड को भौतिक लेबल से सत्यापित करते हैं और लगातार नए जोड़ते हैं — कई उत्पाद अभी सूचीबद्ध नहीं हैं। खाद्य कवरेज पूरा डेटाबेस है।", refTitle:"रेफ़र करें और कमाएँ", refCount:"10 में से {x} — {n} और दोस्त और आपका मुफ़्त साल खुल जाएगा", refOne:"10 में से {x} — 1 और दोस्त और आपका मुफ़्त साल खुल जाएगा", refDone:"हो गया — आपका मुफ़्त साल खुल गया है!", refUntil:"{d} तक असीमित स्कैन", refYourLink:"आपका लिंक", refCopyLink:"लिंक कॉपी करें", refShareInvite:"अपना लिंक साझा करें", refQrNote:"या किसी दोस्त को अपना कोड स्कैन करने दें", refInviteText:"मैं Scan This Item उपयोग कर रहा हूँ — कोई भी किराना बारकोड स्कैन करें और देखें कि आपके खाने में क्या है। मेरे लिंक से मुफ़्त आज़माएँ: {link}", refShareScore:"यह स्कोर साझा करें", refScoreText:"मैंने {name} स्कैन किया — Scan This Item पर {score}/100 {link}", testBanner:"🧪 जाँच मोड — भुगतान जुड़ने तक भुगतान एक अस्थायी जगह है। कोई असली भुगतान नहीं लिया जाता।", limitHit:"आपने अपने 3 मुफ़्त स्कैन इस्तेमाल कर लिए — नीचे दी गई किसी योजना के साथ बिना सीमा स्कैन करें।", promoTitle:"क्या आपके पास कोड है?", promoPh:"अपना कोड लिखें", promoBtn:"कोड लागू करें", promoOk:"कोड लागू हो गया — {d} तक असीमित स्कैन। खुश स्कैनिंग!", promoBad:"यह कोड काम नहीं करता — वर्तनी जाँचकर फिर कोशिश करें।", promoActive:"आपका कोड सक्रिय है — {d} तक असीमित स्कैन।",
    stdF1:"पूरी लाइब्रेरी में नाम खोज", stdF2:"300 स्कैन तक का इतिहास", stdF3:"असीमित ★ पसंदीदा", stdF4:"इंटरनेट चाहिए",
    offF1:"Standard की हर चीज़", offF2:"कॉस्मेटिक स्कैनिंग — सौंदर्य और व्यक्तिगत देखभाल", offF3:"कॉस्मेटिक्स की पूरी सामग्री सूचियाँ", offF4:"Open Beauty Facts डेटाबेस से", offF5:"Find My Beer & Wine — बीयर और वाइन खोज",
    getStandard:"Standard लें", getStandard6:"Standard लें — $6/6 महीने", getStandard12:"Standard लें — $10/साल", getPremium:"Premium लें — $20/साल", upgradePremium:"Premium पर अपग्रेड करें — $20/साल", currentPlanBtn:"मौजूदा योजना",
    rcptTitle:"रसीद स्कैनर — अतिरिक्त", rcptBtn:"जल्द आ रहा है", rcptScanTitle:"मेरी रसीद स्कैन करें",
    rcptBadge:"नया — जाँच में", rcptScanDesc:"अपनी खरीदारी की रसीद की फ़ोटो लें और Scan This Item उस पर हर आइटम को एक साथ खोजता है और हर आइटम की लेबल जानकारी दिखाता है। फ़ोटो आपके फ़ोन पर पढ़ी जाती है; वह कभी अपलोड या सहेजी नहीं जाती।", rcptScanBtn:"मेरी रसीद स्कैन करें", rcptCamBtn:"फ़ोटो लें", rcptGalBtn:"मेरी फ़ोटो से चुनें", rcptReading:"आपकी रसीद पढ़ी जा रही है…",
    rcptChecking:"{n} आइटम जाँचे जा रहे हैं…", rcptNoItems:"उस फ़ोटो से कोई आइटम नहीं पढ़ा जा सका। अच्छी रोशनी में, रसीद पूरे फ़्रेम में हो, ऐसी चपटी फ़ोटो आज़माएँ। आपका मुफ़्त डेमो स्कैन इस्तेमाल नहीं हुआ।", rcptSummary:"{n} आइटम जाँचे गए · {k} को देखने की ज़रूरत है", rcptNotMatched:"{u} का मिलान नहीं हुआ",
    rcptUnmatched:"मिलान नहीं हुआ — इसे खुद जाँचें", rcptRollup:"{n} के लिए — {a}: {list}", rcptMatchedAs:"मिलान: {n}", rcptHistName:"रसीद — {n} आइटम",
    rcptDemoNote:"आपके पास 1 मुफ़्त डेमो रसीद स्कैन है — बटन दबाएँ और रसीद की फ़ोटो चुनें।", rcptDemoUsed:"आपका मुफ़्त डेमो रसीद स्कैन इस्तेमाल हो गया।", rcptGateAddon:"रसीद स्कैन Standard और Premium सदस्यों के लिए +$5/साल का अतिरिक्त है। यह पूरे रसीद संस्करण के साथ आएगा — अभी खरीदा नहीं जा सकता।", rcptErr:"उस फ़ोटो को पढ़ने में कुछ गड़बड़ हुई। कृपया फिर कोशिश करें।",
    checkoutStd:"Standard — 6 महीने के लिए $6 या एक साल के लिए $10 (जाँच मोड)", checkoutPrm:"Premium — 12 महीनों के लिए $20 (जाँच मोड)", checkoutUpg:"Premium पर अपग्रेड — 12 महीनों के लिए $20 (जाँच मोड)। जाँच मोड में बदलाव तुरंत होता है और नया साल शुरू होता है।", payTestBtn:"भुगतान करें — जाँच मोड",
    ccNote:"केवल जाँच भुगतान — यह कार्ड Stripe का सार्वजनिक जाँच कार्ड है। कुछ भी चार्ज नहीं होता।", packTitle:"ऑफ़लाइन पैक", packDesc:"पूरी Scan This Item लाइब्रेरी, इस डिवाइस पर सहेजी गई। एक बार डाउनलोड हो जाने पर, बारकोड जाँच बिना इंटरनेट के काम करती है।", packBtn:"ऑफ़लाइन पैक डाउनलोड करें",
    packHave:"इस डिवाइस पर ऑफ़लाइन पैक: {n} उत्पाद · {d} को अपडेट हुआ", packNone:"इस डिवाइस पर अभी कोई ऑफ़लाइन पैक नहीं है।", packLocked:"ऑफ़लाइन पैक Premium योजना ($20/साल) के साथ आता है।", packFail:"डाउनलोड विफल — अपना कनेक्शन जाँचें और फिर कोशिश करें।",
    histCapFree:"मुफ़्त योजना आपके पिछले 25 स्कैन और 5 ★ पसंदीदा रखती है।", histCapPremium:"Premium: 300 स्कैन तक का इतिहास, असीमित ★ पसंदीदा।", favCap:"मुफ़्त योजना 5 ★ पसंदीदा रखती है — Premium उन्हें असीमित बनाता है।", prodMissPremium:"पूरी लाइब्रेरी में नाम खोज एक Premium सुविधा है — बारकोड स्कैन मुफ़्त रहता है। Premium को 7 दिन आज़माने के लिए मुफ़्त खाता बनाएँ।",
    libSearching:"लाइब्रेरी खोजी जा रही है…", libNone:"लाइब्रेरी में अभी उस नाम से कुछ नहीं मिलता — इसके बजाय बारकोड आज़माएँ।", offOfflineMiss:"आप ऑफ़लाइन हैं और वह बारकोड आपके ऑफ़लाइन पैक में नहीं है। जब आप वापस ऑनलाइन होंगे तो वह लाइव जाँचा जाएगा।" },
  zh: { backToSignin:"返回登录", confirmPwLbl:"确认新密码", errInvalidEmail:"该电子邮箱地址似乎不正确。", errOrigin:"此请求已被阻止。请直接打开 scanthisitem.com 后再试。", errRateLimited:"尝试次数过多 — 请等待几分钟后再试。", errServer:"我们这边出了点问题 — 请稍后再试。", forgotPw:"忘记密码了？", newPwLbl:"新密码", pwHint:"密码必须至少包含 8 个字符。", resetGo:"保存新密码", resetInvalid:"此重置链接无效或已过期。请在登录页面申请新链接。", resetManual:"电子邮件发送尚未设置，因此没有发送链接。请写信至 scanthisitem@gmail.com，我们会手动为您重置密码。", resetMismatch:"两次输入的密码不一致。", resetPrompt:"输入您账户的电子邮箱，我们会向您发送重置密码的链接。", resetSend:"通过电子邮件发送重置链接", resetSent:"如果该邮箱有账户，重置链接正在发送中。如果几分钟内没有收到邮件，请检查垃圾邮件，或写信至 scanthisitem@gmail.com 申请手动重置。", resetSuccess:"您的密码已更改。请使用新密码登录。", resetTitle:"重置您的密码", basisNote:"基于该产品的标签数据 — 配料和标注的过敏原。", sourceLbl:"来源", saferEnd:"标记更少", riskEnd:"标记更多", noAllergens:"该产品的标签数据中未标注任何过敏原。", stillDesc:"已过保质期 — 还能存放多久？", swapCandy:"新鲜水果 — 一个苹果、一根香蕉或一把浆果。", swapChoc:"新鲜浆果或撒了一撮肉桂粉的苹果片。", okWord:"未被标记", okReason:"我们的标记清单中没有任何一项与这种配料相符。", howLink:"我们如何检查", whatsLink:"你的食物里有什么？", title:"Scan This Item", moreWays:"更多检查方式", subsBtn:"订阅", headline:"Food Label Scanner", subtitle:"Scan This Item 扫描条形码，用简单的话回答。", language:"语言",
    histTitle:"扫描历史", histNote:"只保存在这台设备上。点 ★ 保留收藏 — 点一条记录可重新检查。", histEmpty:"还没有扫描记录。扫描一个条形码，它就会出现在这里。", histClear:"清除历史（保留 ★ 收藏）",
    foodTitle:"食品分析器", foodDesc:"这标签里到底有什么？", dairyNote:"在检查自己的食物里有没有乳制品或过敏原？", foodPh:"粘贴任何食品标签的配料表…",
    sampleCandy:"试试：糖果", sampleSoda:"试试：汽水", sampleYogurt:"试试：原味酸奶", analyze:"分析",
    clean:"干净", some:"有一些标记", many:"很多标记", flagsTitle:"被标记的配料",
    allergensTitle:"发现的过敏原", sugarsLine:"发现的添加糖名称", noFlags:"在这个标签里没有发现我们标记清单上的东西。", allergensIncomplete:"此数据库记录中未提供", foodFooter:"测试用的入门清单 — 不是医疗建议。", regionLbl:"选择你的地区", regionUS:"美国",
    regionCA:"加拿大", regionAU:"澳大利亚", regionUK:"英国", regionFR:"法国",
    regionDE:"德国", regionES:"西班牙", regionWorld:"世界（其他所有地方）", scanBtn:"扫描条形码",
    recallsBtn:"召回", recallsDesc:"食品召回提醒。", stillBtn:"还能吃吗？",
    allergiesBtn:"过敏", scanNote:"扫描条形码、输入产品名称或粘贴配料。扫描的条形码会在免费的 Open Food Facts 数据库中实时查找。",
    scanTitle:"扫描条形码", scanClose:"关闭", barcodePh:"输入条形码数字…", barcodeGo:"查找",
    camOff:"这里不能用摄像头扫描 — 请输入条形码数字。", lookingUp:"查找中…", offName:"扫描的产品", offNoIng:"数据库里还没有这个产品的配料表 — 请粘贴标签上的配料。",
    offNotFound:"这个条形码还不在数据库里 — 我们还在不断添加食品和化妆品。粘贴标签上的配料即可获得评分，或试试产品名称。", nfPaste:"粘贴配料", nfName:"按产品名称搜索", srcLabel:"来源：", offNotFoundStore:"这看起来像商店自己打印的条形码（生鲜柜台/熟食）— 它们不在任何产品数据库里。请查看打印的标签，或粘贴它的配料。", nutriScore:"营养评分", nutriScoreComputed:"营养评分（Nutri-Score 方法）", catAdd:"添加剂和化学物质", catSugar:"添加糖",
    catFat:"脂肪和加工", iron:"铁", ironPerServing:"每份", ironPer100g:"每100克", calories:"热量", caloriesPerServing:"每份", caloriesPer100g:"每100克", caloriesDayShare:"≈ 占一天 2,000 千卡的 {p}%", caloriesWholePackage:"整包", caloriesServings:"{n} 份",
    ironDV:"每日价值的{p}%", ironNone:"铁：这个产品没有标明", lvlLow:"低", lvlMed:"中",
    lvlHigh:"高", styleLbl:"样式",
    whoLbl:"谁吃？", nobody:"没有人", familyBtn:"家庭", familyTitle:"家庭",
    familyDesc:"最多3个人，只保存在这台设备上。选择每个人必须避免的过敏原，然后在检查食物前点击顶部的他们的名字。", personLbl:"成员", namePh:"名字（例如：爸爸）", watchLbl:"注意这些过敏原：",
    listenBtn:"朗读", shareBtn:"分享", copied:"已复制！", swapTitle:"更好的选择",
    forTxt:"给{n}：含有{a}。", highSugar:"糖分高", highAdd:"添加剂多", highFat:"脂肪高",
    flaggedN:"有{n}种配料被标记。", swapSoda:"苏打水或白开水 — 一样的气泡，没有糖。", swapChips:"加一点盐的自制原味爆米花。",
    swapSugarGeneric:"找同样的食物但不加糖的版本 — 在标签上查看糖、糖浆和果汁。", swapAddGeneric:"找配料表短而且你都认识的版本。", swapFatGeneric:"找没有部分氢化油或棕榈油的版本。",
    pastedLbl:"食品标签", tabHome:"首页", tabFood:"食物", tabAllergy:"过敏",
    prodPh:"输入产品名称…", prodGo:"检查", prodNote:"名称搜索检查内置的入门产品。条形码扫描会搜索整个 Open Food Facts 数据库。", prodMiss:"还不在测试集中 — 请在下面粘贴它的配料。",
    lookupPh:"查找一种配料…", lookupBtn:"查找", ingListTitle:"这个标签里的配料 — 点一种", flaggedWord:"被标记",
    allergenWord:"主要过敏原", unknownWord:"不在入门词典里", allergenWhat:"9大食品过敏原之一。",
    allergenReason:"对{a}过敏的人必须避免它 — 它必须在食品标签上标明。", unknownWhat:"还不在我们的入门词典里。", unknownReason:"我们还没有这个的卡片。没有记录的问题不等于保证 — 不确定时请查看官方标签。",
    acctTitle:"账户", acctFreeNote:"免费计划 — 3次免费扫描。创建免费账户，开始7天 Premium 试用。", createAcct:"创建免费账户", signInBtn:"登录",
    signOutBtn:"退出登录", upgradeBtn:"升级", authCreateTitle:"创建你的免费账户", authSigninTitle:"登录",
    authDesc:"免费账户会开始7天 Premium 试用。你的密码只以加密哈希保存 — 绝不以明文保存。", acctFirstNote:"先创建你的免费账户 — 付款的那一刻，你的计划就会绑定到它上面。", supportLine:"对订阅有疑问或遇到问题？请给我们发邮件：scanthisitem@gmail.com", emailPh:"电子邮箱地址", passPh:"密码（8个字符以上）", authGoCreate:"创建账户",
    authGoSignin:"登录", authToSignin:"已经有账户了？登录", authToCreate:"第一次来？创建免费账户", planFree:"免费",
    planTrial:"试用", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"你的 Premium 试用还剩{d}天",
    planUntil:"计划有效期至{d}", premiumTitle:"Scan This Item 计划", premiumDesc:"免费计划给你3次免费扫描。付费计划取消限制，还增加了大历史记录、无限收藏和在整个库中按名称搜索 — Premium 计划还增加了化妆品扫描。", payOk:"付款已确认 — 您的计划现已生效。谢谢！", payFail:"我们还无法确认这笔付款。如果您已付款，登录后会自动关联 — 或联系我们，我们会处理。", testBanner:"🧪 测试模式 — 付款正在连接中，结账只是占位。不会收取任何真实付款。", limitHit:"你的3次免费扫描已经用完了 — 或者用下面的计划无限扫描。", promoTitle:"有优惠码吗？", promoPh:"输入你的代码", promoBtn:"兑换代码", promoOk:"代码已应用 — {d}之前无限扫描。扫描愉快！", promoBad:"这个代码无效 — 请检查拼写后重试。", promoActive:"你的代码已激活 — {d}之前无限扫描。", promoUsed:"该代码已被使用 — 每个礼品代码只能使用一次。", followUs:"关注我们", updatesLink:"最新动态", catBeauty:"化妆品", catBeer:"啤酒 / 葡萄酒", cosmeticsTitle:"化妆品", beautyScore:"美容评分", beautyNoScore:"无评分", beautyDisclaimer:"这是成分信息，不是医疗建议。", cosmeticsIng:"成分 (INCI)", cosmeticsLocked:"化妆品扫描包含在 Premium 计划中（$20/年）。", cosmeticsNotFound:"该条形码尚未收录在免费的 Open Beauty Facts 数据库中。", cosmeticsCoverage:"化妆品查询覆盖有限的一组产品，来自 Open Beauty Facts 数据库以及我们根据实物标签核实的记录。我们持续添加新记录——许多产品尚未收录。", premiumCosmeticsNote:"Premium 为有限的一组产品添加化妆品查询。我们根据实物标签核实每条化妆品记录，并持续添加新记录——许多产品尚未收录。食品覆盖范围是完整的数据库。", refTitle:"紹介して特典ゲット", refCount:"{x}/10 — あと{n}人の友達で無料の1年が解放されます", refOne:"{x}/10 — あと1人の友達で無料の1年が解放されます", refDone:"達成しました — 無料の1年が解放されました！", refUntil:"{d}まで無制限スキャン", refYourLink:"あなたのリンク", refCopyLink:"リンクをコピー", refShareInvite:"リンクを共有", refQrNote:"または友達にコードをスキャンしてもらいましょう", refInviteText:"Scan This Itemを使っています — 食品のバーコードをスキャンすると中身が分かります。私のリンクから無料で試せます：{link}", refShareScore:"このスコアを共有", refScoreText:"{name}をスキャンしました — Scan This Itemで{score}/100 {link}", refTitle:"推荐赚奖励", refCount:"已完成 {x}/10 — 再邀请 {n} 位朋友即可解锁免费一年", refOne:"已完成 {x}/10 — 再邀请 1 位朋友即可解锁免费一年", refDone:"成功了 — 您的免费一年已解锁！", refUntil:"无限扫描至{d}", refYourLink:"您的链接", refCopyLink:"复制链接", refShareInvite:"分享您的链接", refQrNote:"或让朋友扫描您的二维码", refInviteText:"我在用 Scan This Item — 扫描任何食品条形码就能看到食物里有什么。用我的链接免费试用：{link}", refShareScore:"分享这个评分", refScoreText:"我扫描了{name} — 在 Scan This Item 上得分 {score}/100 {link}", testBanner:"🧪 测试模式 — 付款正在连接中，结账只是占位。不会收取任何真实付款。", limitHit:"你的3次免费扫描已经用完了 — 或者用下面的计划无限扫描。", promoTitle:"有优惠码吗？", promoPh:"输入你的代码", promoBtn:"兑换代码", promoOk:"代码已应用 — {d}之前无限扫描。扫描愉快！", promoBad:"这个代码无效 — 请检查拼写后重试。", promoActive:"你的代码已激活 — {d}之前无限扫描。",
    stdF1:"在整个库中按名称搜索", stdF2:"最多300次扫描的历史", stdF3:"无限 ★ 收藏", stdF4:"需要网络",
    offF1:"Standard 的全部内容", offF2:"化妆品扫描 — 美容与个人护理", offF3:"化妆品的完整成分列表", offF4:"来自 Open Beauty Facts 数据库", offF5:"Find My Beer & Wine — 啤酒与葡萄酒搜索",
    getStandard:"获取 Standard", getStandard6:"获取 Standard — $6/6个月", getStandard12:"获取 Standard — $10/年", getPremium:"获取 Premium — $20/年", upgradePremium:"升级到 Premium — $20/年", currentPlanBtn:"当前计划",
    rcptTitle:"小票扫描器 — 附加项", rcptBtn:"即将推出", rcptScanTitle:"扫描我的小票",
    rcptBadge:"新功能 — 测试中", rcptScanDesc:"拍一张购物小票的照片，Scan This Item 一次查找上面的每一件商品，并显示每件商品的标签数据。照片在你的手机上读取；从不上传或保存。", rcptScanBtn:"扫描我的小票", rcptCamBtn:"拍一张照片", rcptGalBtn:"从我的照片中选择", rcptReading:"正在读取你的小票…",
    rcptChecking:"正在检查{n}件商品…", rcptNoItems:"无法从这张照片读取任何商品。试试更平整、光线好的照片，让小票填满画面。你的免费演示扫描没有被使用。", rcptSummary:"检查了{n}件商品 · {k}件需要看一下", rcptNotMatched:"{u}件无法匹配",
    rcptUnmatched:"无法匹配 — 请自己检查这件", rcptRollup:"给{n} — {a}：{list}", rcptMatchedAs:"匹配：{n}", rcptHistName:"小票 — {n}件商品",
    rcptDemoNote:"你有1次免费演示小票扫描 — 点按钮选择一张小票照片。", rcptDemoUsed:"你的免费演示小票扫描已使用。", rcptGateAddon:"小票扫描是给 Standard 和 Premium 会员的 +$5/年附加项。它会随小票正式版推出 — 现在还不能购买。", rcptErr:"读取这张照片时出了问题。请再试一次。",
    checkoutStd:"Standard — 6个月 $6 或一年 $10（测试模式）", checkoutPrm:"Premium — $20 / 12个月（测试模式）", checkoutUpg:"升级到 Premium — $20 / 12个月（测试模式）。在测试模式下，切换立即生效并开始新的一年。", payTestBtn:"付款 — 测试模式",
    ccNote:"仅为测试结账 — 这张卡是 Stripe 的公开测试卡。不会收费。", packTitle:"离线包", packDesc:"整个 Scan This Item 库，保存在这台设备上。下载后，没有网络也能检查条形码。", packBtn:"下载离线包",
    packHave:"这台设备上的离线包：{n}个产品 · 更新于{d}", packNone:"这台设备上还没有离线包。", packLocked:"离线包包含在 Premium 计划中（$20/年）。", packFail:"下载失败 — 检查你的连接再试一次。",
    histCapFree:"免费计划保留你最近25次扫描和5个 ★ 收藏。", histCapPremium:"Premium：最多300次扫描的历史，无限 ★ 收藏。", favCap:"免费计划保留5个 ★ 收藏 — Premium 让它们无限。", prodMissPremium:"在整个库中按名称搜索是 Premium 功能 — 条形码扫描保持免费。创建免费账户，试用 Premium 7天。",
    libSearching:"正在搜索库…", libNone:"库里还没有与这个名称匹配的东西 — 试试条形码。", offOfflineMiss:"你离线了，这个条形码不在你的离线包里。等你回到线上时会实时检查。" },
  ja: { backToSignin:"サインインに戻る", confirmPwLbl:"新しいパスワード（確認）", errInvalidEmail:"そのメールアドレスは正しくないようです。", errOrigin:"このリクエストはブロックされました。scanthisitem.com を直接開いてもう一度お試しください。", errRateLimited:"試行回数が多すぎます — 数分待ってからもう一度お試しください。", errServer:"サーバー側で問題が発生しました — しばらくしてからもう一度お試しください。", forgotPw:"パスワードをお忘れですか？", newPwLbl:"新しいパスワード", pwHint:"パスワードは8文字以上で入力してください。", resetGo:"新しいパスワードを保存", resetInvalid:"このリセットリンクは無効か、期限が切れています。サインインページから新しいリンクをリクエストしてください。", resetManual:"メール送信がまだ設定されていないため、リンクは送信されませんでした。scanthisitem@gmail.com までご連絡いただければ、手動でパスワードをリセットします。", resetMismatch:"パスワードが一致しません。", resetPrompt:"アカウントのメールアドレスを入力してください。パスワードをリセットするリンクをお送りします。", resetSend:"リセットリンクをメールで送る", resetSent:"そのメールアドレスにアカウントがある場合、リセットリンクを送信中です。数分以内にメールが届かない場合は、迷惑メールを確認するか、scanthisitem@gmail.com までご連絡ください。手動でリセットします。", resetSuccess:"パスワードが変更されました。新しいパスワードでサインインしてください。", resetTitle:"パスワードをリセット", basisNote:"この製品のラベルデータに基づきます — 原材料と表示されたアレルゲン。", sourceLbl:"出典", saferEnd:"フラグが少ない", riskEnd:"フラグが多い", noAllergens:"この製品のラベルデータにはアレルゲンは表示されていません。", stillDesc:"期限切れ — あとどれくらい持ちますか？", swapCandy:"新鮮な果物 — リンゴ、バナナ、またはひと握りのベリー。", swapChoc:"新鮮なベリー、またはシナモンをひとつまみかけたリンゴのスライス。", okWord:"フラグなし", okReason:"当社のフラグリストのいずれもこの原材料に該当しません。", howLink:"チェック方法", whatsLink:"あなたの食べ物には何が入っていますか？", title:"Scan This Item", moreWays:"その他の確認方法", subsBtn:"サブスクリプション", headline:"Food Label Scanner", subtitle:"Scan This Itemはバーコードをスキャンして、やさしい言葉で答えます。", language:"言語",
    histTitle:"スキャン履歴", histNote:"この端末にだけ保存されます。★をタップするとお気に入りに残ります — 項目をタップすると再チェックできます。", histEmpty:"まだスキャンがありません。バーコードをスキャンすると、ここに表示されます。", histClear:"履歴を消す（★お気に入りは残ります）",
    foodTitle:"食品アナライザー", foodDesc:"このラベルには本当は何が入っているの？", dairyNote:"自分の食べ物の乳製品やアレルゲンをチェックしていますか？", foodPh:"食品ラベルの原材料リストを貼り付けてください…",
    sampleCandy:"試す：キャンディ", sampleSoda:"試す：炭酸飲料", sampleYogurt:"試す：プレーンヨーグルト", analyze:"分析する",
    clean:"クリーン", some:"フラグ少し", many:"フラグ多数", flagsTitle:"フラグされた原材料",
    allergensTitle:"見つかったアレルゲン", sugarsLine:"見つかった添加糖の名前", noFlags:"このラベルでは、フラグリストのものは見つかりませんでした。", allergensIncomplete:"このデータベースの記録には記載されていません", foodFooter:"テスト用のスターターリスト — 医療アドバイスではありません。", regionLbl:"地域を選んでください", regionUS:"アメリカ合衆国",
    regionCA:"カナダ", regionAU:"オーストラリア", regionUK:"イギリス", regionFR:"フランス",
    regionDE:"ドイツ", regionES:"スペイン", regionWorld:"世界（その他の地域）", scanBtn:"バーコードをスキャン",
    recallsBtn:"リコール", recallsDesc:"食品リコールのお知らせ。", stillBtn:"まだ食べられる？",
    allergiesBtn:"アレルギー", scanNote:"バーコードをスキャンするか、商品名を入力するか、原材料を貼り付けてください。スキャンしたバーコードは無料のOpen Food Factsデータベースでリアルタイムに検索されます。",
    scanTitle:"バーコードをスキャン", scanClose:"閉じる", barcodePh:"バーコードの数字を入力…", barcodeGo:"検索",
    camOff:"ここではカメラスキャンは使えません — バーコードの数字を入力してください。", lookingUp:"検索中…", offName:"スキャンした商品", offNoIng:"この商品の原材料リストはデータベースにまだありません — ラベルの原材料を貼り付けてください。",
    offNotFound:"そのバーコードはまだデータベースにありません — 食品と化粧品を追加中です。ラベルの原材料を貼り付けるとスコアが得られます。または商品名をお試しください。", nfPaste:"原材料を貼り付け", nfName:"商品名で検索", srcLabel:"出典:", offNotFoundStore:"これはお店で印刷されたバーコードのようです（生鮮カウンター／デリ）— どの商品データベースにもありません。印刷されたラベルを確認するか、その原材料を貼り付けてください。", nutriScore:"栄養スコア", nutriScoreComputed:"栄養スコア（Nutri-Score方式）", catAdd:"添加物と化学物質", catSugar:"添加された糖",
    catFat:"脂質と加工", iron:"鉄分", ironPerServing:"1食分あたり", ironPer100g:"100gあたり", calories:"カロリー", caloriesPerServing:"1食分あたり", caloriesPer100g:"100gあたり", caloriesDayShare:"≈ 1日 2,000 キロカロリーの {p}%", caloriesWholePackage:"パッケージ全体", caloriesServings:"{n} 食分",
    ironDV:"1日分の値の{p}%", ironNone:"鉄分：この商品には表示がありません", lvlLow:"低", lvlMed:"中",
    lvlHigh:"高", styleLbl:"スタイル",
    whoLbl:"誰が食べますか？", nobody:"誰もいない", familyBtn:"家族", familyTitle:"家族",
    familyDesc:"最大3人まで、この端末にだけ保存されます。各人が避けなければならないアレルゲンを選び、食品をチェックする前に上部の名前をタップしてください。", personLbl:"メンバー", namePh:"名前（例：パパ）", watchLbl:"このアレルゲンに注意：",
    listenBtn:"聞く", shareBtn:"共有", copied:"コピーしました！", swapTitle:"より良い選択",
    forTxt:"{n}さんへ：{a}が含まれています。", highSugar:"糖分が高め", highAdd:"添加物が多め", highFat:"脂質が高め",
    flaggedN:"{n}個の原材料がフラグされました。", swapSoda:"炭酸水または普通の水 — 同じシュワシュワ感で、砂糖なし。", swapChips:"塩をひとつまみ加えた、素の自家製ポップコーン。",
    swapSugarGeneric:"添加糖なしの同じ食品を探してください — ラベルで砂糖、シロップ、果汁を確認してください。", swapAddGeneric:"原材料リストが短く、知っているものばかりのバージョンを探してください。", swapFatGeneric:"部分水素添加油やパーム油が入っていないバージョンを探してください。",
    pastedLbl:"食品ラベル", tabHome:"ホーム", tabFood:"食べ物", tabAllergy:"アレルギー",
    prodPh:"商品名を入力…", prodGo:"チェック", prodNote:"名前検索は内蔵のスターター商品をチェックします。バーコードスキャンはOpen Food Factsデータベース全体を検索します。", prodMiss:"テストセットにまだありません — 下に原材料を貼り付けてください。",
    lookupPh:"原材料を検索…", lookupBtn:"検索", ingListTitle:"このラベルの原材料 — タップしてください", flaggedWord:"フラグ済み",
    allergenWord:"主要アレルゲン", unknownWord:"スターター辞書にありません", allergenWhat:"9大食品アレルゲンのひとつです。",
    allergenReason:"{a}アレルギーの人は避けなければなりません — 食品ラベルへの表示が義務付けられています。", unknownWhat:"スターター辞書にまだありません。", unknownReason:"この項目のカードはまだありません。記録された心配がないことは保証ではありません — 不明な場合は公式ラベルを確認してください。",
    acctTitle:"アカウント", acctFreeNote:"無料プラン — 3回まで無料スキャン。無料アカウントを作成して、7日間のPremiumトライアルを始めましょう。", createAcct:"無料アカウントを作成", signInBtn:"サインイン",
    signOutBtn:"サインアウト", upgradeBtn:"アップグレード", authCreateTitle:"無料アカウントを作成", authSigninTitle:"サインイン",
    authDesc:"無料アカウントで7日間のPremiumトライアルが始まります。パスワードは暗号化されたハッシュとしてのみ保存され、平文では決して保存されません。", acctFirstNote:"まず無料アカウントを作成してください — お支払いの瞬間にプランがアカウントに紐づきます。", supportLine:"ご質問やサブスクリプションの問題は？メールでお問い合わせください：scanthisitem@gmail.com", emailPh:"メールアドレス", passPh:"パスワード（8文字以上）", authGoCreate:"アカウントを作成",
    authGoSignin:"サインイン", authToSignin:"すでにアカウントをお持ちですか？サインイン", authToCreate:"初めてですか？無料アカウントを作成", planFree:"無料",
    planTrial:"トライアル", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Premiumトライアルの残りは{d}日です",
    planUntil:"プランは{d}まで有効", premiumTitle:"Scan This Itemプラン", premiumDesc:"無料プランでは3回まで無料でスキャンできます。有料プランでは上限がなくなり、大きな履歴、無制限のお気に入り、ライブラリ全体での名前検索が追加されます — Premiumプランでは化粧品スキャンも使えます。", payOk:"お支払いが確認できました — プランが有効になりました。ありがとうございます！", payFail:"そのお支払いをまだ確認できませんでした。お支払い済みの場合は、サインイン時にリンクされます — またはお問い合わせください。", testBanner:"🧪 テストモード — 支払いの接続中は、チェックアウトは仮のものです。実際の支払いは発生しません。", limitHit:"無料スキャン3回分を使い切りました — または下のプランで無制限にスキャンできます。", promoTitle:"コードをお持ちですか？", promoPh:"コードを入力", promoBtn:"コードを使う", promoOk:"コードが適用されました — {d}まで無制限スキャン。楽しいスキャンを！", promoBad:"そのコードは使えません — つづりを確認してもう一度お試しください。", promoActive:"コードは有効です — {d}まで無制限スキャン。", promoUsed:"そのコードはすでに使用されています — ギフトコードは1回のみ使用できます。", followUs:"フォローする", updatesLink:"お知らせ", catBeauty:"化粧品", catBeer:"ビール / ワイン", cosmeticsTitle:"化粧品", beautyScore:"美容スコア", beautyNoScore:"スコアなし", beautyDisclaimer:"これは成分情報であり、医療アドバイスではありません。", cosmeticsIng:"成分 (INCI)", cosmeticsLocked:"化粧品スキャンはPremiumプラン（$20/年）に含まれます。", cosmeticsNotFound:"そのバーコードは無料のOpen Beauty Factsデータベースにまだありません。", cosmeticsCoverage:"化粧品検索は、Open Beauty Factsデータベースと、実際のラベルで確認したレコードから取得した限られた製品セットを対象としています。着実に新しいものを追加しています——まだ掲載されていない製品も多くあります。", premiumCosmeticsNote:"Premiumでは、限られた製品セット向けの化粧品検索が追加されます。すべての化粧品レコードを実際のラベルで確認し、着実に新しいものを追加しています——まだ掲載されていない製品も多くあります。食品のカバー範囲はデータベース全体です。", refTitle:"추천하고 받으세요", refCount:"{x}/10 — 친구 {n}명이 더 가입하면 무료 1년이 열립니다", refOne:"{x}/10 — 친구 1명이 더 가입하면 무료 1년이 열립니다", refDone:"해냈습니다 — 무료 1년이 열렸습니다!", refUntil:"{d}까지 무제한 스캔", refYourLink:"내 링크", refCopyLink:"링크 복사", refShareInvite:"링크 공유하기", refQrNote:"또는 친구가 내 코드를 스캔하게 하세요", refInviteText:"Scan This Item을 사용 중입니다 — 식품 바코드를 스캔하면 무엇이 들어있는지 알 수 있습니다. 제 링크로 무료로 써보세요: {link}", refShareScore:"이 점수 공유하기", refScoreText:"{name}을(를) 스캔했습니다 — Scan This Item에서 {score}/100 {link}", testBanner:"🧪 テストモード — 支払いの接続中は、チェックアウトは仮のものです。実際の支払いは発生しません。", limitHit:"無料スキャン3回分を使い切りました — または下のプランで無制限にスキャンできます。", promoTitle:"コードをお持ちですか？", promoPh:"コードを入力", promoBtn:"コードを使う", promoOk:"コードが適用されました — {d}まで無制限スキャン。楽しいスキャンを！", promoBad:"そのコードは使えません — つづりを確認してもう一度お試しください。", promoActive:"コードは有効です — {d}まで無制限スキャン。",
    stdF1:"ライブラリ全体で名前検索", stdF2:"最大300件のスキャン履歴", stdF3:"無制限の★お気に入り", stdF4:"インターネットが必要",
    offF1:"Standardのすべて", offF2:"化粧品スキャン — 美容とパーソナルケア", offF3:"化粧品の全成分リスト", offF4:"Open Beauty Factsデータベースから", offF5:"Find My Beer & Wine — ビール＆ワイン検索",
    getStandard:"Standardを取得", getStandard6:"Standardを取得 — $6/6か月", getStandard12:"Standardを取得 — $10/年", getPremium:"Premiumを取得 — $20/年", upgradePremium:"Premiumにアップグレード — $20/年", currentPlanBtn:"現在のプラン",
    rcptTitle:"レシートスキャナー — 追加オプション", rcptBtn:"近日公開", rcptScanTitle:"レシートをスキャン",
    rcptBadge:"新機能 — テスト中", rcptScanDesc:"買い物レシートの写真を撮ると、Scan This Itemが載っているすべての品目を一度に検索し、品目ごとのラベルデータを表示します。写真はあなたの電話で読み取られます。アップロードも保存もされません。", rcptScanBtn:"レシートをスキャン", rcptCamBtn:"写真を撮る", rcptGalBtn:"写真から選ぶ", rcptReading:"レシートを読み取り中…",
    rcptChecking:"{n}品目をチェック中…", rcptNoItems:"その写真から品目を読み取れませんでした。もっと平らに、明るい場所で、レシートが画面いっぱいになる写真を試してください。無料のデモスキャンは使われていません。", rcptSummary:"{n}品目をチェック · {k}品目を確認してください", rcptNotMatched:"{u}品目は一致しませんでした",
    rcptUnmatched:"一致しません — 自分で確認してください", rcptRollup:"{n}さんへ — {a}：{list}", rcptMatchedAs:"一致：{n}", rcptHistName:"レシート — {n}品目",
    rcptDemoNote:"無料のデモレシートスキャンが1回あります — ボタンをタップしてレシートの写真を選んでください。", rcptDemoUsed:"無料のデモレシートスキャンは使用済みです。", rcptGateAddon:"レシートスキャンはStandardとPremiumメンバー向けの+$5/年の追加オプションです。レシート正式版とともに提供され、まだ購入できません。", rcptErr:"その写真の読み取り中に問題が発生しました。もう一度お試しください。",
    checkoutStd:"Standard — 6か月 $6 または1年 $10（テストモード）", checkoutPrm:"Premium — 12か月で$20（テストモード）", checkoutUpg:"Premiumへのアップグレード — 12か月で$20（テストモード）。テストモードでは切り替えは即時で、新しい1年が始まります。", payTestBtn:"支払う — テストモード",
    ccNote:"テストチェックアウトのみ — このカードはStripeの公開テストカードです。請求は発生しません。", packTitle:"オフラインパック", packDesc:"Scan This Itemライブラリ全体をこの端末に保存します。ダウンロードすれば、インターネットなしでバーコードチェックができます。", packBtn:"オフラインパックをダウンロード",
    packHave:"この端末のオフラインパック：{n}製品 · {d}に更新", packNone:"この端末にはまだオフラインパックがありません。", packLocked:"オフラインパックはPremiumプラン（$20/年）に含まれます。", packFail:"ダウンロードに失敗しました — 接続を確認してもう一度お試しください。",
    histCapFree:"無料プランでは最近のスキャン25件と★お気に入り5件が保持されます。", histCapPremium:"Premium：最大300件のスキャン履歴、無制限の★お気に入り。", favCap:"無料プランでは★お気に入り5件まで — Premiumでは無制限になります。", prodMissPremium:"ライブラリ全体での名前検索はPremium機能です — バーコードスキャンは無料のままです。無料アカウントを作成してPremiumを7日間試してください。",
    libSearching:"ライブラリを検索中…", libNone:"その名前と一致するものはライブラリにまだありません — バーコードを試してください。", offOfflineMiss:"オフラインで、そのバーコードはオフラインパックにありません。オンラインに戻ったらリアルタイムでチェックされます。" },
  ko: { backToSignin:"로그인으로 돌아가기", confirmPwLbl:"새 비밀번호 확인", errInvalidEmail:"이메일 주소가 올바르지 않은 것 같습니다.", errOrigin:"이 요청이 차단되었습니다. scanthisitem.com 을 직접 열고 다시 시도하세요.", errRateLimited:"시도가 너무 많습니다 — 몇 분 기다린 후 다시 시도하세요.", errServer:"저희 측에서 문제가 발생했습니다 — 잠시 후 다시 시도해 주세요.", forgotPw:"비밀번호를 잊으셨나요?", newPwLbl:"새 비밀번호", pwHint:"비밀번호는 8자 이상이어야 합니다.", resetGo:"새 비밀번호 저장", resetInvalid:"이 재설정 링크는 유효하지 않거나 만료되었습니다. 로그인 페이지에서 새 링크를 요청하세요.", resetManual:"이메일 전송이 아직 설정되지 않아 링크가 전송되지 않았습니다. scanthisitem@gmail.com 으로 연락하시면 비밀번호를 수동으로 재설정해 드립니다.", resetMismatch:"두 비밀번호가 일치하지 않습니다.", resetPrompt:"계정의 이메일을 입력하시면 비밀번호를 재설정할 수 있는 링크를 보내드립니다.", resetSend:"재설정 링크를 이메일로 보내기", resetSent:"해당 이메일로 계정이 있으면 재설정 링크가 전송 중입니다. 몇 분 안에 이메일이 오지 않으면 스팸함을 확인하거나 scanthisitem@gmail.com 으로 연락해 수동 재설정을 요청하세요.", resetSuccess:"비밀번호가 변경되었습니다. 새 비밀번호로 로그인하세요.", resetTitle:"비밀번호 재설정", basisNote:"이 제품의 라벨 데이터를 기준으로 합니다 — 재료 및 표시된 알레르기 유발 물질.", sourceLbl:"출처", saferEnd:"표시 적음", riskEnd:"표시 많음", noAllergens:"이 제품의 라벨 데이터에는 알레르기 유발 물질이 표시되어 있지 않습니다.", stillDesc:"기한이 지났습니다 — 얼마나 더 보관할 수 있나요?", swapCandy:"신선한 과일 — 사과, 바나나 또는 한 줌의 베리.", swapChoc:"신선한 베리 또는 시나몬을 살짝 뿌린 사과 슬라이스.", okWord:"표시 없음", okReason:"표시 목록의 어떤 항목도 이 재료와 일치하지 않습니다.", howLink:"검사 방법", whatsLink:"당신의 음식에는 무엇이 들어 있나요?", title:"Scan This Item", moreWays:"다른 확인 방법", subsBtn:"구독", headline:"Food Label Scanner", subtitle:"Scan This Item는 바코드를 스캔하고 쉬운 말로 답합니다.", language:"언어",
    histTitle:"스캔 기록", histNote:"이 기기에만 저장됩니다. ★를 눌러 즐겨찾기로 남기고 — 항목을 누르면 다시 확인할 수 있습니다.", histEmpty:"아직 스캔이 없습니다. 바코드를 스캔하면 여기에 나타납니다.", histClear:"기록 지우기 (★ 즐겨찾기는 유지)",
    foodTitle:"식품 분석기", foodDesc:"이 라벨 안에 실제로 무엇이 들어 있을까요?", dairyNote:"내 음식에서 유제품이나 알레르기 유발 물질을 확인하고 있나요?", foodPh:"식품 라벨의 재료 목록을 붙여넣으세요…",
    sampleCandy:"시도: 사탕", sampleSoda:"시도: 탄산음료", sampleYogurt:"시도: 플레인 요거트", analyze:"분석하기",
    clean:"깨끗함", some:"표시 몇 개", many:"표시 많음", flagsTitle:"표시된 재료",
    allergensTitle:"발견된 알레르기 유발 물질", sugarsLine:"발견된 첨가당 이름", noFlags:"이 라벨에서 표시 목록에 있는 것은 발견되지 않았습니다.", allergensIncomplete:"이 데이터베이스 기록에 제공되지 않음", foodFooter:"테스트용 시작 목록 — 의학적 조언이 아닙니다.", regionLbl:"지역을 선택하세요", regionUS:"미국",
    regionCA:"캐나다", regionAU:"호주", regionUK:"영국", regionFR:"프랑스",
    regionDE:"독일", regionES:"스페인", regionWorld:"전 세계 (그 외 모든 곳)", scanBtn:"바코드 스캔",
    recallsBtn:"리콜", recallsDesc:"식품 리콜 알림.", stillBtn:"아직 먹어도 될까요?",
    allergiesBtn:"알레르기", scanNote:"바코드를 스캔하거나, 제품 이름을 입력하거나, 재료를 붙여넣으세요. 스캔한 바코드는 무료 Open Food Facts 데이터베이스에서 실시간으로 조회됩니다.",
    scanTitle:"바코드 스캔", scanClose:"닫기", barcodePh:"바코드 숫자를 입력하세요…", barcodeGo:"조회",
    camOff:"여기서는 카메라 스캔을 사용할 수 없습니다 — 바코드 숫자를 입력하세요.", lookingUp:"조회 중…", offName:"스캔한 제품", offNoIng:"이 제품은 데이터베이스에 아직 재료 목록이 없습니다 — 라벨의 재료를 붙여넣으세요.",
    offNotFound:"그 바코드는 아직 데이터베이스에 없습니다 — 식품과 화장품을 계속 추가하고 있습니다. 라벨의 재료를 붙여넣으면 점수를 받을 수 있습니다. 또는 제품 이름을 시도해 보세요.", nfPaste:"재료 붙여넣기", nfName:"제품 이름으로 검색", srcLabel:"출처:", offNotFoundStore:"이것은 매장에서 인쇄한 바코드 같습니다 (신선 코너 / 델리) — 그런 것은 어떤 제품 데이터베이스에도 없습니다. 인쇄된 라벨을 확인하거나 그 재료를 붙여넣으세요.", nutriScore:"영양 점수", nutriScoreComputed:"영양 점수 (Nutri-Score 방식)", catAdd:"첨가물과 화학물질", catSugar:"첨가당",
    catFat:"지방과 가공", iron:"철분", ironPerServing:"1회 제공량당", ironPer100g:"100g당", calories:"칼로리", caloriesPerServing:"1회 제공량당", caloriesPer100g:"100g당", caloriesDayShare:"≈ 하루 2,000칼로리의 {p}%", caloriesWholePackage:"패키지 전체", caloriesServings:"{n}회분",
    ironDV:"하루 기준치의 {p}%", ironNone:"철분: 이 제품에는 표시되어 있지 않습니다", lvlLow:"낮음", lvlMed:"중간",
    lvlHigh:"높음", styleLbl:"스타일",
    whoLbl:"누가 먹나요?", nobody:"아무도 없음", familyBtn:"가족", familyTitle:"가족",
    familyDesc:"최대 3명까지, 이 기기에만 저장됩니다. 각 사람이 피해야 할 알레르기 유발 물질을 선택한 뒤, 음식을 확인하기 전에 위쪽에서 그 사람의 이름을 누르세요.", personLbl:"구성원", namePh:"이름 (예: 아빠)", watchLbl:"이 알레르기 유발 물질을 주의하세요:",
    listenBtn:"듣기", shareBtn:"공유", copied:"복사됨!", swapTitle:"더 좋은 선택",
    forTxt:"{n} 님께: {a} 포함되어 있습니다.", highSugar:"당분 높음", highAdd:"첨가물 많음", highFat:"지방 높음",
    flaggedN:"재료 {n}개가 표시되었습니다.", swapSoda:"탄산수나 그냥 물 — 같은 탄산감, 설탕 없이.", swapChips:"소금 한 꼬집을 넣은 집에서 만든 팝콘.",
    swapSugarGeneric:"첨가당이 없는 같은 음식을 찾으세요 — 라벨에서 설탕, 시럽, 주스를 확인하세요.", swapAddGeneric:"재료 목록이 짧고 아는 것들로 된 버전을 찾으세요.", swapFatGeneric:"부분 경화유나 팜유가 없는 버전을 찾으세요.",
    pastedLbl:"식품 라벨", tabHome:"홈", tabFood:"음식", tabAllergy:"알레르기",
    prodPh:"제품 이름을 입력하세요…", prodGo:"확인", prodNote:"이름 검색은 내장된 시작 제품을 확인합니다. 바코드 스캔은 Open Food Facts 데이터베이스 전체를 검색합니다.", prodMiss:"아직 테스트 세트에 없습니다 — 아래에 그 재료를 붙여넣으세요.",
    lookupPh:"재료 조회…", lookupBtn:"조회", ingListTitle:"이 라벨의 재료 — 하나를 누르세요", flaggedWord:"표시됨",
    allergenWord:"주요 알레르기 유발 물질", unknownWord:"시작 사전에 없음", allergenWhat:"9대 식품 알레르기 유발 물질 중 하나입니다.",
    allergenReason:"{a} 알레르기가 있는 사람은 이것을 피해야 합니다 — 식품 라벨에 표시되어야 합니다.", unknownWhat:"아직 저희 시작 사전에 없습니다.", unknownReason:"아직 이것에 대한 카드가 없습니다. 기록된 우려가 없다고 보장되는 것은 아닙니다 — 확실하지 않으면 공식 라벨을 확인하세요.",
    acctTitle:"계정", acctFreeNote:"무료 요금제 — 3회 무료 스캔. 무료 계정을 만들어 7일 Premium 체험을 시작하세요.", createAcct:"무료 계정 만들기", signInBtn:"로그인",
    signOutBtn:"로그아웃", upgradeBtn:"업그레이드", authCreateTitle:"무료 계정 만들기", authSigninTitle:"로그인",
    authDesc:"무료 계정은 7일 Premium 체험을 시작합니다. 비밀번호는 뒤섞인 해시로만 저장됩니다 — 절대 평문으로 저장되지 않습니다.", acctFirstNote:"먼저 무료 계정을 만드세요 — 결제하는 순간 요금제가 계정에 연결됩니다.", supportLine:"질문이 있거나 구독에 문제가 있나요? 이메일로 문의하세요: scanthisitem@gmail.com", emailPh:"이메일 주소", passPh:"비밀번호 (8자 이상)", authGoCreate:"계정 만들기",
    authGoSignin:"로그인", authToSignin:"이미 계정이 있나요? 로그인하세요", authToCreate:"처음이신가요? 무료 계정을 만드세요", planFree:"무료",
    planTrial:"체험", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Premium 체험이 {d}일 남았습니다",
    planUntil:"요금제는 {d}까지 활성", premiumTitle:"Scan This Item 요금제", premiumDesc:"무료 요금제는 3회 무료 스캔을 제공합니다. 유료 요금제는 제한을 없애고 큰 기록, 무제한 즐겨찾기, 전체 라이브러리에서 이름 검색을 추가합니다 — Premium 요금제는 화장품 스캔을 추가합니다.", payOk:"결제가 확인되었습니다 — 요금제가 이제 활성화되었습니다. 감사합니다!", payFail:"아직 그 결제를 확인하지 못했습니다. 결제하셨다면 로그인할 때 연결됩니다 — 또는 문의해 주시면 해결해 드리겠습니다.", testBanner:"🧪 테스트 모드 — 결제가 연결되는 동안 체크아웃은 임시 자리입니다. 실제 결제는 이루어지지 않습니다.", limitHit:"무료 스캔 3회를 모두 사용했습니다 — 아래 요금제로 무제한 스캔하세요.", promoTitle:"코드가 있으신가요?", promoPh:"코드를 입력하세요", promoBtn:"코드 사용", promoOk:"코드가 적용되었습니다 — {d}까지 무제한 스캔. 즐거운 스캔 되세요!", promoBad:"그 코드는 사용할 수 없습니다 — 철자를 확인하고 다시 시도하세요.", promoActive:"코드가 활성화되었습니다 — {d}까지 무제한 스캔.", promoUsed:"이미 사용된 코드입니다 — 기프트 코드는 한 번만 사용할 수 있습니다.", followUs:"팔로우하기", updatesLink:"소식", catBeauty:"화장품", catBeer:"맥주 / 와인", cosmeticsTitle:"화장품", beautyScore:"뷰티 점수", beautyNoScore:"점수 없음", beautyDisclaimer:"이것은 성분 정보이며 의학적 조언이 아닙니다.", cosmeticsIng:"성분 (INCI)", cosmeticsLocked:"화장품 스캔은 Premium 요금제($20/년)에 포함됩니다.", cosmeticsNotFound:"그 바코드는 아직 무료 Open Beauty Facts 데이터베이스에 없습니다.", cosmeticsCoverage:"화장품 조회는 Open Beauty Facts 데이터베이스와 실제 라벨로 확인한 기록에서 가져온 제한된 제품 세트를 다룹니다. 꾸준히 새 기록을 추가합니다 — 아직 등록되지 않은 제품이 많습니다.", premiumCosmeticsNote:"Premium은 제한된 제품 세트에 대한 화장품 조회를 추가합니다. 모든 화장품 기록을 실제 라벨로 확인하고 꾸준히 새 기록을 추가합니다 — 아직 등록되지 않은 제품이 많습니다. 식품 커버리지는 전체 데이터베이스입니다.", refTitle:"Ajak & dapatkan", refCount:"{x} dari 10 — {n} teman lagi dan tahun gratis Anda terbuka", refOne:"{x} dari 10 — 1 teman lagi dan tahun gratis Anda terbuka", refDone:"Berhasil — tahun gratis Anda sudah terbuka!", refUntil:"Pemindaian tanpa batas hingga {d}", refYourLink:"Link Anda", refCopyLink:"Salin link", refShareInvite:"Bagikan link Anda", refQrNote:"Atau biarkan teman memindai kode Anda", refInviteText:"Saya memakai Scan This Item — pindai barcode bahan makanan apa pun dan lihat isi makanan Anda. Coba gratis dengan link saya: {link}", refShareScore:"Bagikan skor ini", refScoreText:"Saya memindai {name} — {score}/100 di Scan This Item {link}", testBanner:"🧪 테스트 모드 — 결제가 연결되는 동안 체크아웃은 임시 자리입니다. 실제 결제는 이루어지지 않습니다.", limitHit:"무료 스캔 3회를 모두 사용했습니다 — 아래 요금제로 무제한 스캔하세요.", promoTitle:"코드가 있으신가요?", promoPh:"코드를 입력하세요", promoBtn:"코드 사용", promoOk:"코드가 적용되었습니다 — {d}까지 무제한 스캔. 즐거운 스캔 되세요!", promoBad:"그 코드는 사용할 수 없습니다 — 철자를 확인하고 다시 시도하세요.", promoActive:"코드가 활성화되었습니다 — {d}까지 무제한 스캔.",
    stdF1:"전체 라이브러리에서 이름 검색", stdF2:"최대 300개 스캔 기록", stdF3:"무제한 ★ 즐겨찾기", stdF4:"인터넷 필요",
    offF1:"Standard의 모든 것", offF2:"화장품 스캔 — 뷰티 및 퍼스널 케어", offF3:"화장품의 전체 성분 목록", offF4:"Open Beauty Facts 데이터베이스에서", offF5:"Find My Beer & Wine — 맥주 & 와인 검색",
    getStandard:"Standard 받기", getStandard6:"Standard 받기 — $6/6개월", getStandard12:"Standard 받기 — $10/년", getPremium:"Premium 받기 — $20/년", upgradePremium:"Premium으로 업그레이드 — $20/년", currentPlanBtn:"현재 요금제",
    rcptTitle:"영수증 스캐너 — 추가 옵션", rcptBtn:"곧 출시", rcptScanTitle:"내 영수증 스캔",
    rcptBadge:"새 기능 — 테스트 중", rcptScanDesc:"장보기 영수증 사진을 찍으면 Scan This Item가 그 위의 모든 항목을 한 번에 검색하고 각 항목의 라벨 데이터를 표시합니다. 사진은 휴대폰에서 읽히며, 절대 업로드되거나 저장되지 않습니다.", rcptScanBtn:"내 영수증 스캔", rcptCamBtn:"사진 찍기", rcptGalBtn:"내 사진에서 선택", rcptReading:"영수증을 읽는 중…",
    rcptChecking:"항목 {n}개를 확인 중…", rcptNoItems:"그 사진에서 항목을 읽을 수 없었습니다. 빛이 좋고 영수증이 화면을 가득 채우는 더 평평한 사진을 시도하세요. 무료 데모 스캔은 사용되지 않았습니다.", rcptSummary:"항목 {n}개 확인됨 · {k}개는 살펴봐야 합니다", rcptNotMatched:"{u}개 일치하지 않음",
    rcptUnmatched:"일치하지 않음 — 직접 확인하세요", rcptRollup:"{n} 님께 — {a}: {list}", rcptMatchedAs:"일치: {n}", rcptHistName:"영수증 — 항목 {n}개",
    rcptDemoNote:"무료 데모 영수증 스캔 1회가 있습니다 — 버튼을 누르고 영수증 사진을 선택하세요.", rcptDemoUsed:"무료 데모 영수증 스캔을 사용했습니다.", rcptGateAddon:"영수증 스캔은 Standard와 Premium 회원을 위한 +$5/년 추가 옵션입니다. 영수증 정식 출시와 함께 열리며 — 아직 구매할 수 없습니다.", rcptErr:"그 사진을 읽는 중 문제가 생겼습니다. 다시 시도해 주세요.",
    checkoutStd:"Standard — 6개월 $6 또는 1년 $10 (테스트 모드)", checkoutPrm:"Premium — 12개월에 $20 (테스트 모드)", checkoutUpg:"Premium으로 업그레이드 — 12개월에 $20 (테스트 모드). 테스트 모드에서는 전환이 즉시 이루어지고 새 1년이 시작됩니다.", payTestBtn:"결제 — 테스트 모드",
    ccNote:"테스트 체크아웃 전용 — 이 카드는 Stripe의 공개 테스트 카드입니다. 아무것도 청구되지 않습니다.", packTitle:"오프라인 팩", packDesc:"전체 Scan This Item 라이브러리가 이 기기에 저장됩니다. 다운로드하면 인터넷 없이 바코드 확인이 작동합니다.", packBtn:"오프라인 팩 다운로드",
    packHave:"이 기기의 오프라인 팩: 제품 {n}개 · {d}에 업데이트됨", packNone:"이 기기에 아직 오프라인 팩이 없습니다.", packLocked:"오프라인 팩은 Premium 요금제($20/년)에 포함됩니다.", packFail:"다운로드 실패 — 연결을 확인하고 다시 시도하세요.",
    histCapFree:"무료 요금제는 최근 스캔 25개와 ★ 즐겨찾기 5개를 유지합니다.", histCapPremium:"Premium: 최대 300개 스캔 기록, 무제한 ★ 즐겨찾기.", favCap:"무료 요금제는 ★ 즐겨찾기 5개를 유지합니다 — Premium은 무제한으로 만듭니다.", prodMissPremium:"전체 라이브러리에서 이름 검색은 Premium 기능입니다 — 바코드 스캔은 무료로 유지됩니다. 무료 계정을 만들어 Premium을 7일 동안 시도하세요.",
    libSearching:"라이브러리 검색 중…", libNone:"라이브러리에 아직 그 이름과 일치하는 것이 없습니다 — 바코드를 시도하세요.", offOfflineMiss:"오프라인 상태이고 그 바코드는 오프라인 팩에 없습니다. 다시 온라인이 되면 실시간으로 확인됩니다." },
  id: { backToSignin:"Kembali ke halaman masuk", confirmPwLbl:"Konfirmasi kata sandi baru", errInvalidEmail:"Alamat email itu sepertinya tidak benar.", errOrigin:"Permintaan ini diblokir. Buka scanthisitem.com secara langsung dan coba lagi.", errRateLimited:"Terlalu banyak percobaan — tunggu beberapa menit dan coba lagi.", errServer:"Terjadi kesalahan di pihak kami — silakan coba lagi sebentar lagi.", forgotPw:"Lupa kata sandi?", newPwLbl:"Kata sandi baru", pwHint:"Kata sandi harus terdiri dari minimal 8 karakter.", resetGo:"Simpan kata sandi baru", resetInvalid:"Link reset ini tidak valid atau sudah kedaluwarsa. Minta yang baru dari halaman masuk.", resetManual:"Pengiriman email belum diatur, jadi tidak ada link yang dikirim. Tulis ke scanthisitem@gmail.com dan kami akan mengatur ulang kata sandi Anda secara manual.", resetMismatch:"Kedua kata sandi tidak cocok.", resetPrompt:"Masukkan email akun Anda dan kami akan mengirimkan link untuk mengatur ulang kata sandi Anda.", resetSend:"Kirim link reset lewat email", resetSent:"Jika email itu memiliki akun, link reset sedang dikirim. Jika tidak ada email yang tiba dalam beberapa menit, periksa spam atau tulis ke scanthisitem@gmail.com untuk reset manual.", resetSuccess:"Kata sandi Anda telah diubah. Masuk dengan kata sandi baru Anda.", resetTitle:"Atur ulang kata sandi Anda", basisNote:"Berdasarkan data label produk ini — bahan dan alergen yang dinyatakan.", sourceLbl:"Sumber", saferEnd:"Lebih sedikit tanda", riskEnd:"Lebih banyak tanda", noAllergens:"Tidak ada alergen yang dinyatakan dalam data label produk ini.", stillDesc:"Lewat tanggal — berapa lama masih tahan?", swapCandy:"Buah segar — sebuah apel, pisang, atau segenggam beri.", swapChoc:"Beri segar atau irisan apel dengan sejumput kayu manis.", okWord:"Tidak ditandai", okReason:"Tidak ada dalam daftar tanda kami yang cocok dengan bahan ini.", howLink:"Cara kami memeriksa", whatsLink:"Apa isi makanan Anda?", title:"Scan This Item", moreWays:"Cara lain untuk memeriksa", subsBtn:"Langganan", headline:"Food Label Scanner", subtitle:"Scan This Item memindai barcode dan menjawab dengan kata-kata sederhana.", language:"Bahasa",
    histTitle:"Riwayat pindai", histNote:"Disimpan hanya di perangkat ini. Ketuk ★ untuk menyimpan favorit — ketuk item untuk memeriksanya lagi.", histEmpty:"Belum ada pindai. Pindai barcode dan akan muncul di sini.", histClear:"Hapus riwayat (★ favorit tetap disimpan)",
    foodTitle:"Penganalisis Makanan", foodDesc:"Apa sebenarnya isi label ini?", dairyNote:"Memeriksa produk susu atau alergen di makanan Anda sendiri?", foodPh:"Tempel daftar bahan dari label makanan apa pun…",
    sampleCandy:"Coba: Permen", sampleSoda:"Coba: Soda", sampleYogurt:"Coba: Yogurt Tawar", analyze:"Analisis",
    clean:"BERSIH", some:"BEBERAPA TANDA", many:"BANYAK TANDA", flagsTitle:"Bahan yang ditandai",
    allergensTitle:"Alergen yang ditemukan", sugarsLine:"Nama gula tambahan yang ditemukan", noFlags:"Tidak ada dari daftar tanda kami yang ditemukan di label ini.", allergensIncomplete:"Tidak tersedia dalam catatan basis data ini", foodFooter:"Daftar awal untuk pengujian — bukan saran medis.", regionLbl:"Pilih wilayah Anda", regionUS:"Amerika Serikat",
    regionCA:"Kanada", regionAU:"Australia", regionUK:"Britania Raya", regionFR:"Prancis",
    regionDE:"Jerman", regionES:"Spanyol", regionWorld:"Dunia (semua tempat lain)", scanBtn:"PINDAI BARCODE",
    recallsBtn:"Penarikan", recallsDesc:"Peringatan penarikan makanan.", stillBtn:"Masih Bagus?",
    allergiesBtn:"Alergi", scanNote:"Pindai barcode, ketik nama produk, atau tempel bahan-bahannya. Barcode yang dipindai dicari langsung di database Open Food Facts yang gratis.",
    scanTitle:"Pindai barcode", scanClose:"Tutup", barcodePh:"Ketik nomor barcode…", barcodeGo:"Cari",
    camOff:"Pemindaian kamera tidak tersedia di sini — ketik nomor barcode sebagai gantinya.", lookingUp:"Mencari…", offName:"Produk yang dipindai", offNoIng:"Belum ada daftar bahan di database untuk produk ini — tempel bahan dari label sebagai gantinya.",
    offNotFound:"Barcode itu belum ada di database — kami masih menambahkan makanan dan kosmetik. Tempel bahan-bahan dari label untuk mendapatkan skor, atau coba nama produknya.", nfPaste:"Tempel bahan-bahan", nfName:"Cari berdasarkan nama produk", srcLabel:"Sumber:", offNotFoundStore:"Itu tampaknya barcode yang dicetak toko (konter segar / deli) — itu tidak ada di database produk mana pun. Periksa label yang dicetak, atau tempel bahan-bahannya.", nutriScore:"Skor nutrisi", nutriScoreComputed:"Skor nutrisi (metode Nutri-Score)", catAdd:"Bahan Tambahan & Kimia", catSugar:"Gula Tambahan",
    catFat:"Lemak & Pengolahan", iron:"Zat Besi", ironPerServing:"per sajian", ironPer100g:"per 100 g", calories:"Kalori", caloriesPerServing:"per sajian", caloriesPer100g:"per 100 g", caloriesDayShare:"≈ {p}% dari hari 2.000 kalori", caloriesWholePackage:"Seluruh kemasan", caloriesServings:"{n} sajian",
    ironDV:"{p}% dari nilai harian", ironNone:"Zat besi: tidak tercantum untuk produk ini", lvlLow:"RENDAH", lvlMed:"SEDANG",
    lvlHigh:"TINGGI", styleLbl:"Gaya",
    whoLbl:"Siapa yang makan?", nobody:"Tidak ada", familyBtn:"Keluarga", familyTitle:"Keluarga",
    familyDesc:"Hingga 3 orang, disimpan hanya di perangkat ini. Pilih alergen yang harus dihindari setiap orang, lalu ketuk namanya di atas sebelum memeriksa makanan.", personLbl:"Orang", namePh:"Nama (cth. Ayah)", watchLbl:"Perhatikan alergen ini:",
    listenBtn:"Dengarkan", shareBtn:"Bagikan", copied:"Disalin!", swapTitle:"Pilihan yang lebih baik",
    forTxt:"Untuk {n}: mengandung {a}.", highSugar:"Gula tinggi", highAdd:"Bahan tambahan tinggi", highFat:"Lemak tinggi",
    flaggedN:"{n} bahan ditandai.", swapSoda:"Air soda atau air biasa — gelembung yang sama, tanpa gula.", swapChips:"Popcorn biasa buatan sendiri dengan sejumput garam.",
    swapSugarGeneric:"Cari makanan yang sama tanpa gula tambahan — periksa label untuk gula, sirup, dan jus.", swapAddGeneric:"Cari versi dengan daftar bahan pendek yang Anda kenal.", swapFatGeneric:"Cari versi tanpa minyak terhidrogenasi sebagian atau minyak sawit.",
    pastedLbl:"Label makanan", tabHome:"Beranda", tabFood:"Makanan", tabAllergy:"Alergi",
    prodPh:"Ketik nama produk…", prodGo:"Periksa", prodNote:"Pencarian nama memeriksa produk awal bawaan. Pindai barcode mencari di seluruh database Open Food Facts.", prodMiss:"Belum ada di set pengujian — tempel bahan-bahannya di bawah sebagai gantinya.",
    lookupPh:"Cari bahan…", lookupBtn:"Cari", ingListTitle:"Bahan-bahan di label ini — ketuk satu", flaggedWord:"Ditandai",
    allergenWord:"Alergen utama", unknownWord:"Tidak ada di kamus awal", allergenWhat:"Salah satu dari 9 alergen makanan utama.",
    allergenReason:"Orang yang alergi terhadap {a} harus menghindarinya — itu harus dicantumkan di label makanan.", unknownWhat:"Belum ada di kamus awal kami.", unknownReason:"Kami belum punya kartu untuk yang ini. Tidak adanya kekhawatiran yang tercatat bukanlah jaminan — periksa label resmi jika tidak yakin.",
    acctTitle:"Akun", acctFreeNote:"Paket gratis — 3 pemindaian gratis. Buat akun gratis untuk memulai uji coba Premium 7 hari.", createAcct:"Buat akun gratis", signInBtn:"Masuk",
    signOutBtn:"Keluar", upgradeBtn:"Tingkatkan", authCreateTitle:"Buat akun gratis Anda", authSigninTitle:"Masuk",
    authDesc:"Akun gratis memulai uji coba Premium 7 hari. Kata sandi Anda disimpan hanya sebagai kode acak — tidak pernah dalam teks biasa.", acctFirstNote:"Buat akun gratis Anda dulu — paket Anda akan terhubung ke akun tersebut saat Anda membayar.", supportLine:"Ada pertanyaan atau masalah dengan langganan Anda? Kirim email ke: scanthisitem@gmail.com", emailPh:"Alamat email", passPh:"Kata sandi (8+ karakter)", authGoCreate:"Buat akun",
    authGoSignin:"Masuk", authToSignin:"Sudah punya akun? Masuk", authToCreate:"Baru di sini? Buat akun gratis", planFree:"GRATIS",
    planTrial:"UJI COBA", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Sisa uji coba Premium Anda {d} hari",
    planUntil:"Paket aktif hingga {d}", premiumTitle:"Paket Scan This Item", premiumDesc:"Paket gratis memberi Anda 3 pemindaian gratis. Paket berbayar menghapus batas dan menambahkan riwayat besar, favorit tanpa batas, dan pencarian nama di seluruh perpustakaan — dan paket Premium menambahkan pemindaian kosmetik.", payOk:"Pembayaran terkonfirmasi — paket Anda sekarang aktif. Terima kasih!", payFail:"Kami belum dapat mengonfirmasi pembayaran itu. Jika Anda sudah membayar, itu akan tertaut saat Anda masuk — atau hubungi kami dan kami akan menyelesaikannya.", testBanner:"🧪 MODE UJI — pembayaran adalah tempat sementara selama pembayaran sedang dihubungkan. Tidak ada pembayaran nyata yang diambil.", limitHit:"Anda sudah menggunakan 3 pemindaian gratis Anda — pindai tanpa batas dengan salah satu paket di bawah.", promoTitle:"Punya kode?", promoPh:"Masukkan kode Anda", promoBtn:"Pakai kode", promoOk:"Kode diterapkan — pemindaian tanpa batas hingga {d}. Selamat memindai!", promoBad:"Kode itu tidak bekerja — periksa ejaannya dan coba lagi.", promoActive:"Kode Anda aktif — pemindaian tanpa batas hingga {d}.", promoUsed:"Kode itu sudah dipakai — setiap kode hadiah hanya berlaku satu kali.", followUs:"Ikuti kami", updatesLink:"Pembaruan", catBeauty:"Kosmetik", catBeer:"Bir / Anggur", cosmeticsTitle:"Kosmetik", beautyScore:"Skor kecantikan", beautyNoScore:"Tidak ada skor", beautyDisclaimer:"Ini adalah informasi bahan, bukan nasihat medis.", cosmeticsIng:"Bahan (INCI)", cosmeticsLocked:"Pemindaian kosmetik disertakan dengan paket Premium ($20/tahun).", cosmeticsNotFound:"Barcode itu belum ada di database gratis Open Beauty Facts.", cosmeticsCoverage:"Pencarian kosmetik mencakup rangkaian produk yang terbatas, yang diambil dari basis data Open Beauty Facts dan catatan yang kami verifikasi dari label fisik. Kami terus menambahkan yang baru — banyak produk belum terdaftar.", premiumCosmeticsNote:"Premium menambahkan pencarian kosmetik untuk rangkaian produk yang terbatas. Kami memverifikasi setiap catatan kosmetik dari label fisik dan terus menambahkan yang baru — banyak produk belum terdaftar. Cakupan makanan adalah seluruh basis data.", testBanner:"🧪 MODE UJI — pembayaran adalah tempat sementara selama pembayaran sedang dihubungkan. Tidak ada pembayaran nyata yang diambil.", limitHit:"Anda sudah menggunakan 3 pemindaian gratis Anda — pindai tanpa batas dengan salah satu paket di bawah.", promoTitle:"Punya kode?", promoPh:"Masukkan kode Anda", promoBtn:"Pakai kode", promoOk:"Kode diterapkan — pemindaian tanpa batas hingga {d}. Selamat memindai!", promoBad:"Kode itu tidak bekerja — periksa ejaannya dan coba lagi.", promoActive:"Kode Anda aktif — pemindaian tanpa batas hingga {d}.",
    stdF1:"Pencarian nama di seluruh perpustakaan", stdF2:"Riwayat hingga 300 pindai", stdF3:"★ favorit tanpa batas", stdF4:"Memerlukan internet",
    offF1:"Semua yang ada di Standard", offF2:"Pemindaian kosmetik — kecantikan & perawatan pribadi", offF3:"Daftar lengkap bahan kosmetik", offF4:"Dari database Open Beauty Facts", offF5:"Find My Beer & Wine — pencarian bir & anggur",
    getStandard:"Ambil Standard", getStandard6:"Ambil Standard — $6/6 bulan", getStandard12:"Ambil Standard — $10/tahun", getPremium:"Ambil Premium — $20/tahun", upgradePremium:"Tingkatkan ke Premium — $20/tahun", currentPlanBtn:"Paket saat ini",
    rcptTitle:"Pemindai struk — tambahan", rcptBtn:"Segera hadir", rcptScanTitle:"Pindai struk saya",
    rcptBadge:"BARU — DALAM PENGUJIAN", rcptScanDesc:"Ambil foto struk belanja Anda dan Scan This Item mencari setiap item di dalamnya sekaligus dan menampilkan data label setiap item. Foto dibaca di ponsel Anda; tidak pernah diunggah atau disimpan.", rcptScanBtn:"Pindai struk saya", rcptCamBtn:"Ambil foto", rcptGalBtn:"Pilih dari foto saya", rcptReading:"Membaca struk Anda…",
    rcptChecking:"Memeriksa {n} item…", rcptNoItems:"Tidak dapat membaca item apa pun dari foto itu. Coba foto yang lebih rata dengan cahaya yang baik dan struk memenuhi bingkai. Pindai demo gratis Anda tidak digunakan.", rcptSummary:"{n} item diperiksa · {k} perlu dilihat", rcptNotMatched:"{u} tidak cocok",
    rcptUnmatched:"Tidak cocok — periksa yang ini sendiri", rcptRollup:"Untuk {n} — {a}: {list}", rcptMatchedAs:"Cocok: {n}", rcptHistName:"Struk — {n} item",
    rcptDemoNote:"Anda punya 1 pindai struk demo gratis — ketuk tombol dan pilih foto struk.", rcptDemoUsed:"Pindai struk demo gratis Anda sudah digunakan.", rcptGateAddon:"Pindai struk adalah tambahan +$5/tahun untuk anggota Standard dan Premium. Hadir dengan rilis struk lengkap — belum bisa dibeli.", rcptErr:"Terjadi kesalahan saat membaca foto itu. Silakan coba lagi.",
    checkoutStd:"Standard — $6 untuk 6 bulan atau $10 untuk setahun (mode uji)", checkoutPrm:"Premium — $20 untuk 12 bulan (mode uji)", checkoutUpg:"Tingkatkan ke Premium — $20 untuk 12 bulan (mode uji). Dalam mode uji peralihan langsung dan memulai tahun baru.", payTestBtn:"Bayar — MODE UJI",
    ccNote:"Pembayaran uji saja — kartu ini adalah kartu uji publik Stripe. Tidak ada yang ditagih.", packTitle:"Paket offline", packDesc:"Seluruh perpustakaan Scan This Item, disimpan di perangkat ini. Setelah diunduh, pemeriksaan barcode bekerja tanpa internet sama sekali.", packBtn:"Unduh paket offline",
    packHave:"Paket offline di perangkat ini: {n} produk · diperbarui {d}", packNone:"Belum ada paket offline di perangkat ini.", packLocked:"Paket offline disertakan dengan paket Premium ($20/tahun).", packFail:"Pengunduhan gagal — periksa koneksi Anda dan coba lagi.",
    histCapFree:"Paket gratis menyimpan 25 pindai terakhir dan 5 ★ favorit Anda.", histCapPremium:"Premium: riwayat hingga 300 pindai, ★ favorit tanpa batas.", favCap:"Paket gratis menyimpan 5 ★ favorit — Premium membuatnya tanpa batas.", prodMissPremium:"Pencarian nama di seluruh perpustakaan adalah fitur Premium — pemindaian barcode tetap gratis. Buat akun gratis untuk mencoba Premium selama 7 hari.",
    libSearching:"Mencari di perpustakaan…", libNone:"Belum ada di perpustakaan yang cocok dengan nama itu — coba barcode sebagai gantinya.", offOfflineMiss:"Anda offline dan barcode itu tidak ada di paket offline Anda. Akan diperiksa langsung saat Anda kembali online." },
  vi: { backToSignin:"Quay lại đăng nhập", confirmPwLbl:"Xác nhận mật khẩu mới", errInvalidEmail:"Địa chỉ email đó có vẻ không đúng.", errOrigin:"Yêu cầu này đã bị chặn. Hãy mở trực tiếp scanthisitem.com và thử lại.", errRateLimited:"Quá nhiều lần thử — hãy đợi vài phút rồi thử lại.", errServer:"Đã xảy ra lỗi ở phía chúng tôi — vui lòng thử lại sau ít phút.", forgotPw:"Quên mật khẩu?", newPwLbl:"Mật khẩu mới", pwHint:"Mật khẩu phải có ít nhất 8 ký tự.", resetGo:"Lưu mật khẩu mới", resetInvalid:"Liên kết đặt lại này không hợp lệ hoặc đã hết hạn. Hãy yêu cầu liên kết mới từ trang đăng nhập.", resetManual:"Việc gửi email chưa được thiết lập, vì vậy chưa có liên kết nào được gửi. Hãy viết thư tới scanthisitem@gmail.com và chúng tôi sẽ đặt lại mật khẩu của bạn theo cách thủ công.", resetMismatch:"Hai mật khẩu không khớp.", resetPrompt:"Nhập email của tài khoản và chúng tôi sẽ gửi cho bạn một liên kết để đặt lại mật khẩu.", resetSend:"Gửi liên kết đặt lại qua email", resetSent:"Nếu email đó có tài khoản, một liên kết đặt lại đang được gửi đi. Nếu sau vài phút không có email nào đến, hãy kiểm tra thư rác hoặc viết thư tới scanthisitem@gmail.com để đặt lại thủ công.", resetSuccess:"Mật khẩu của bạn đã được thay đổi. Đăng nhập bằng mật khẩu mới.", resetTitle:"Đặt lại mật khẩu của bạn", basisNote:"Dựa trên dữ liệu nhãn của sản phẩm này — thành phần và chất gây dị ứng đã khai báo.", sourceLbl:"Nguồn", saferEnd:"Ít dấu hiệu hơn", riskEnd:"Nhiều dấu hiệu hơn", noAllergens:"Không có chất gây dị ứng nào được khai báo trong dữ liệu nhãn của sản phẩm này.", stillDesc:"Quá hạn — còn giữ được bao lâu?", swapCandy:"Trái cây tươi — một quả táo, một quả chuối hoặc một nắm quả mọng.", swapChoc:"Quả mọng tươi hoặc lát táo với một chút quế.", okWord:"Không bị đánh dấu", okReason:"Không có gì trong danh sách đánh dấu của chúng tôi khớp với thành phần này.", howLink:"Cách chúng tôi kiểm tra", whatsLink:"Trong thức ăn của bạn có gì?", title:"Scan This Item", moreWays:"Thêm cách kiểm tra", subsBtn:"Đăng ký", headline:"Food Label Scanner", subtitle:"Scan This Item quét mã vạch và trả lời bằng lời dễ hiểu.", language:"Ngôn ngữ",
    histTitle:"Lịch sử quét", histNote:"Chỉ lưu trên thiết bị này. Nhấn ★ để giữ mục yêu thích — nhấn vào một mục để kiểm tra lại.", histEmpty:"Chưa có lần quét nào. Quét một mã vạch và nó sẽ hiện ở đây.", histClear:"Xóa lịch sử (giữ ★ yêu thích)",
    foodTitle:"Máy phân tích thực phẩm", foodDesc:"Trong nhãn này thực sự có gì?", dairyNote:"Đang kiểm tra sữa hoặc chất gây dị ứng trong đồ ăn của bạn?", foodPh:"Dán danh sách thành phần từ bất kỳ nhãn thực phẩm nào…",
    sampleCandy:"Thử: Kẹo", sampleSoda:"Thử: Nước ngọt có ga", sampleYogurt:"Thử: Sữa chua nguyên chất", analyze:"Phân tích",
    clean:"SẠCH", some:"MỘT SỐ CẢNH BÁO", many:"NHIỀU CẢNH BÁO", flagsTitle:"Thành phần bị đánh dấu",
    allergensTitle:"Chất gây dị ứng tìm thấy", sugarsLine:"Tên đường thêm vào tìm thấy", noFlags:"Không tìm thấy thứ gì trong danh sách đánh dấu của chúng tôi trên nhãn này.", allergensIncomplete:"Không có trong bản ghi cơ sở dữ liệu này", foodFooter:"Danh sách khởi đầu để kiểm tra — không phải lời khuyên y tế.", regionLbl:"Chọn khu vực của bạn", regionUS:"Hoa Kỳ",
    regionCA:"Canada", regionAU:"Úc", regionUK:"Vương quốc Anh", regionFR:"Pháp",
    regionDE:"Đức", regionES:"Tây Ban Nha", regionWorld:"Thế giới (mọi nơi khác)", scanBtn:"QUÉT MÃ VẠCH",
    recallsBtn:"Thu hồi", recallsDesc:"Cảnh báo thu hồi thực phẩm.", stillBtn:"Còn ăn được không?",
    allergiesBtn:"Dị ứng", scanNote:"Quét mã vạch, nhập tên sản phẩm, hoặc dán thành phần. Mã vạch đã quét được tra trực tiếp trong cơ sở dữ liệu Open Food Facts miễn phí.",
    scanTitle:"Quét mã vạch", scanClose:"Đóng", barcodePh:"Nhập các số của mã vạch…", barcodeGo:"Tra cứu",
    camOff:"Quét bằng máy ảnh không khả dụng ở đây — hãy nhập các số của mã vạch.", lookingUp:"Đang tra cứu…", offName:"Sản phẩm đã quét", offNoIng:"Sản phẩm này chưa có danh sách thành phần trong cơ sở dữ liệu — hãy dán thành phần từ nhãn.",
    offNotFound:"Mã vạch đó chưa có trong cơ sở dữ liệu — chúng tôi vẫn đang thêm thực phẩm và mỹ phẩm. Dán thành phần trên nhãn để nhận điểm, hoặc thử tên sản phẩm.", nfPaste:"Dán thành phần", nfName:"Tìm theo tên sản phẩm", srcLabel:"Nguồn:", offNotFoundStore:"Đó có vẻ là mã vạch do cửa hàng in (quầy tươi sống / đồ nguội) — chúng không có trong bất kỳ cơ sở dữ liệu sản phẩm nào. Hãy kiểm tra nhãn đã in, hoặc dán thành phần của nó.", nutriScore:"Điểm dinh dưỡng", nutriScoreComputed:"Điểm dinh dưỡng (phương pháp Nutri-Score)", catAdd:"Phụ gia & Hóa chất", catSugar:"Đường thêm vào",
    catFat:"Chất béo & Chế biến", iron:"Sắt", ironPerServing:"mỗi khẩu phần", ironPer100g:"mỗi 100 g", calories:"Calo", caloriesPerServing:"mỗi khẩu phần", caloriesPer100g:"mỗi 100 g", caloriesDayShare:"≈ {p}% của một ngày 2.000 calo", caloriesWholePackage:"Toàn bộ gói", caloriesServings:"{n} khẩu phần",
    ironDV:"{p}% giá trị hằng ngày", ironNone:"Sắt: không ghi cho sản phẩm này", lvlLow:"THẤP", lvlMed:"TRUNG BÌNH",
    lvlHigh:"CAO", styleLbl:"Phong cách",
    whoLbl:"Ai ăn?", nobody:"Không ai", familyBtn:"Gia đình", familyTitle:"Gia đình",
    familyDesc:"Tối đa 3 người, chỉ lưu trên thiết bị này. Chọn các chất gây dị ứng mà mỗi người phải tránh, rồi nhấn tên của họ ở trên trước khi kiểm tra một món ăn.", personLbl:"Người", namePh:"Tên (ví dụ: Bố)", watchLbl:"Chú ý các chất gây dị ứng này:",
    listenBtn:"Nghe", shareBtn:"Chia sẻ", copied:"Đã sao chép!", swapTitle:"Lựa chọn tốt hơn",
    forTxt:"Cho {n}: chứa {a}.", highSugar:"Nhiều đường", highAdd:"Nhiều phụ gia", highFat:"Nhiều chất béo",
    flaggedN:"Đã đánh dấu {n} thành phần.", swapSoda:"Nước có ga hoặc nước lọc — cùng bọt ga, không có đường.", swapChips:"Bỏng ngô tự làm đơn giản với một chút muối.",
    swapSugarGeneric:"Tìm cùng món ăn đó nhưng không thêm đường — kiểm tra nhãn để tìm đường, siro và nước ép.", swapAddGeneric:"Tìm phiên bản có danh sách thành phần ngắn mà bạn nhận ra.", swapFatGeneric:"Tìm phiên bản không có dầu hydro hóa một phần hoặc dầu cọ.",
    pastedLbl:"Nhãn thực phẩm", tabHome:"Trang chủ", tabFood:"Đồ ăn", tabAllergy:"Dị ứng",
    prodPh:"Nhập tên sản phẩm…", prodGo:"Kiểm tra", prodNote:"Tìm theo tên kiểm tra các sản phẩm khởi đầu có sẵn. Quét mã vạch tìm trong toàn bộ cơ sở dữ liệu Open Food Facts.", prodMiss:"Chưa có trong bộ kiểm tra — hãy dán thành phần của nó ở dưới.",
    lookupPh:"Tra cứu một thành phần…", lookupBtn:"Tra cứu", ingListTitle:"Các thành phần trên nhãn này — nhấn vào một cái", flaggedWord:"Bị đánh dấu",
    allergenWord:"Chất gây dị ứng chính", unknownWord:"Không có trong từ điển khởi đầu", allergenWhat:"Một trong 9 chất gây dị ứng thực phẩm chính.",
    allergenReason:"Người bị dị ứng với {a} phải tránh nó — nó phải được ghi trên nhãn thực phẩm.", unknownWhat:"Chưa có trong từ điển khởi đầu của chúng tôi.", unknownReason:"Chúng tôi chưa có thẻ cho cái này. Không có lo ngại được ghi lại không phải là bảo đảm — hãy kiểm tra nhãn chính thức nếu không chắc.",
    acctTitle:"Tài khoản", acctFreeNote:"Gói miễn phí — 3 lần quét miễn phí. Tạo tài khoản miễn phí để bắt đầu 7 ngày dùng thử Premium.", createAcct:"Tạo tài khoản miễn phí", signInBtn:"Đăng nhập",
    signOutBtn:"Đăng xuất", upgradeBtn:"Nâng cấp", authCreateTitle:"Tạo tài khoản miễn phí của bạn", authSigninTitle:"Đăng nhập",
    authDesc:"Tài khoản miễn phí bắt đầu 7 ngày dùng thử Premium. Mật khẩu của bạn chỉ được lưu dưới dạng mã băm đã xáo trộn — không bao giờ dưới dạng chữ thường.", acctFirstNote:"Hãy tạo tài khoản miễn phí trước — gói của bạn sẽ được gắn vào tài khoản ngay khi bạn thanh toán.", supportLine:"Có câu hỏi hoặc vấn đề với gói đăng ký của bạn? Hãy gửi email cho chúng tôi: scanthisitem@gmail.com", emailPh:"Địa chỉ email", passPh:"Mật khẩu (8+ ký tự)", authGoCreate:"Tạo tài khoản",
    authGoSignin:"Đăng nhập", authToSignin:"Đã có tài khoản? Đăng nhập", authToCreate:"Mới ở đây? Tạo tài khoản miễn phí", planFree:"MIỄN PHÍ",
    planTrial:"DÙNG THỬ", planStandard:"STANDARD", planPremium:"PREMIUM", trialLeft:"Bạn còn {d} ngày dùng thử Premium",
    planUntil:"Gói có hiệu lực đến {d}", premiumTitle:"Các gói Scan This Item", premiumDesc:"Gói miễn phí cho bạn 3 lần quét miễn phí. Các gói trả phí bỏ giới hạn và thêm lịch sử lớn, yêu thích không giới hạn và tìm theo tên trong toàn bộ thư viện — và gói Premium thêm tính năng quét mỹ phẩm.", payOk:"Đã xác nhận thanh toán — gói của bạn hiện đã hoạt động. Cảm ơn bạn!", payFail:"Chúng tôi chưa xác nhận được khoản thanh toán đó. Nếu bạn đã trả, nó sẽ liên kết khi bạn đăng nhập — hoặc liên hệ với chúng tôi để được xử lý.", testBanner:"🧪 CHẾ ĐỘ KIỂM TRA — thanh toán là phần giữ chỗ trong khi thanh toán đang được kết nối. Không có khoản thanh toán thật nào được thực hiện.", limitHit:"Bạn đã dùng hết 3 lần quét miễn phí — quét không giới hạn với một trong các gói bên dưới.", promoTitle:"Bạn có mã không?", promoPh:"Nhập mã của bạn", promoBtn:"Dùng mã", promoOk:"Đã áp dụng mã — quét không giới hạn đến {d}. Chúc bạn quét vui!", promoBad:"Mã đó không dùng được — kiểm tra chính tả và thử lại.", promoActive:"Mã của bạn đang hoạt động — quét không giới hạn đến {d}.", promoUsed:"Mã đó đã được sử dụng — mỗi mã quà tặng chỉ dùng được một lần.", followUs:"Theo dõi chúng tôi", updatesLink:"Cập nhật", catBeauty:"Mỹ phẩm", catBeer:"Bia / Rượu vang", cosmeticsTitle:"Mỹ phẩm", beautyScore:"Điểm làm đẹp", beautyNoScore:"Không có điểm", beautyDisclaimer:"Đây là thông tin về thành phần, không phải lời khuyên y tế.", cosmeticsIng:"Thành phần (INCI)", cosmeticsLocked:"Quét mỹ phẩm đi kèm gói Premium ($20/năm).", cosmeticsNotFound:"Mã vạch đó chưa có trong cơ sở dữ liệu Open Beauty Facts miễn phí.", cosmeticsCoverage:"Tra cứu mỹ phẩm bao gồm một tập hợp sản phẩm giới hạn, lấy từ cơ sở dữ liệu Open Beauty Facts và các bản ghi chúng tôi xác minh từ nhãn thực tế. Chúng tôi liên tục bổ sung bản ghi mới — nhiều sản phẩm chưa được liệt kê.", premiumCosmeticsNote:"Premium bổ sung tra cứu mỹ phẩm cho một tập hợp sản phẩm giới hạn. Chúng tôi xác minh mọi bản ghi mỹ phẩm từ nhãn thực tế và liên tục bổ sung bản ghi mới — nhiều sản phẩm chưa được liệt kê. Phạm vi thực phẩm là toàn bộ cơ sở dữ liệu.", refTitle:"Giới thiệu & nhận quà", refCount:"{x} trên 10 — thêm {n} người bạn nữa và năm miễn phí của bạn sẽ mở", refOne:"{x} trên 10 — thêm 1 người bạn nữa và năm miễn phí của bạn sẽ mở", refDone:"Thành công — năm miễn phí của bạn đã mở!", refUntil:"Quét không giới hạn đến {d}", refYourLink:"Liên kết của bạn", refCopyLink:"Sao chép liên kết", refShareInvite:"Chia sẻ liên kết của bạn", refQrNote:"Hoặc để bạn bè quét mã của bạn", refInviteText:"Tôi đang dùng Scan This Item — quét bất kỳ mã vạch thực phẩm nào và xem trong món ăn có gì. Dùng thử miễn phí bằng liên kết của tôi: {link}", refShareScore:"Chia sẻ điểm này", refScoreText:"Tôi đã quét {name} — {score}/100 trên Scan This Item {link}", testBanner:"🧪 CHẾ ĐỘ KIỂM TRA — thanh toán là phần giữ chỗ trong khi thanh toán đang được kết nối. Không có khoản thanh toán thật nào được thực hiện.", limitHit:"Bạn đã dùng hết 3 lần quét miễn phí — quét không giới hạn với một trong các gói bên dưới.", promoTitle:"Bạn có mã không?", promoPh:"Nhập mã của bạn", promoBtn:"Dùng mã", promoOk:"Đã áp dụng mã — quét không giới hạn đến {d}. Chúc bạn quét vui!", promoBad:"Mã đó không dùng được — kiểm tra chính tả và thử lại.", promoActive:"Mã của bạn đang hoạt động — quét không giới hạn đến {d}.",
    stdF1:"Tìm theo tên trong toàn bộ thư viện", stdF2:"Lịch sử tới 300 lần quét", stdF3:"★ yêu thích không giới hạn", stdF4:"Cần internet",
    offF1:"Mọi thứ trong Standard", offF2:"Quét mỹ phẩm — làm đẹp & chăm sóc cá nhân", offF3:"Danh sách đầy đủ thành phần mỹ phẩm", offF4:"Từ cơ sở dữ liệu Open Beauty Facts", offF5:"Find My Beer & Wine — tìm kiếm bia & rượu vang",
    getStandard:"Lấy Standard", getStandard6:"Lấy Standard — $6/6 tháng", getStandard12:"Lấy Standard — $10/năm", getPremium:"Lấy Premium — $20/năm", upgradePremium:"Nâng cấp lên Premium — $20/năm", currentPlanBtn:"Gói hiện tại",
    rcptTitle:"Máy quét hóa đơn — tiện ích thêm", rcptBtn:"Sắp ra mắt", rcptScanTitle:"Quét hóa đơn của tôi",
    rcptBadge:"MỚI — ĐANG KIỂM TRA", rcptScanDesc:"Chụp ảnh hóa đơn mua sắm của bạn và Scan This Item tra cứu mọi món trên đó cùng lúc và hiển thị dữ liệu nhãn của từng món. Ảnh được đọc ngay trên điện thoại của bạn; không bao giờ được tải lên hay lưu lại.", rcptScanBtn:"Quét hóa đơn của tôi", rcptCamBtn:"Chụp ảnh", rcptGalBtn:"Chọn từ ảnh của tôi", rcptReading:"Đang đọc hóa đơn của bạn…",
    rcptChecking:"Đang kiểm tra {n} món…", rcptNoItems:"Không đọc được món nào từ ảnh đó. Hãy thử ảnh phẳng hơn, ánh sáng tốt và hóa đơn lấp đầy khung hình. Lần quét demo miễn phí của bạn chưa bị dùng.", rcptSummary:"Đã kiểm tra {n} món · {k} món cần xem lại", rcptNotMatched:"{u} món không khớp",
    rcptUnmatched:"Không khớp — hãy tự kiểm tra món này", rcptRollup:"Cho {n} — {a}: {list}", rcptMatchedAs:"Khớp: {n}", rcptHistName:"Hóa đơn — {n} món",
    rcptDemoNote:"Bạn có 1 lần quét hóa đơn demo miễn phí — nhấn nút và chọn ảnh hóa đơn.", rcptDemoUsed:"Lần quét hóa đơn demo miễn phí của bạn đã được dùng.", rcptGateAddon:"Quét hóa đơn là tiện ích thêm +$5/năm cho thành viên Standard và Premium. Nó đến cùng bản phát hành hóa đơn đầy đủ — chưa mua được.", rcptErr:"Đã xảy ra lỗi khi đọc ảnh đó. Vui lòng thử lại.",
    checkoutStd:"Standard — $6 cho 6 tháng hoặc $10 cho một năm (chế độ kiểm tra)", checkoutPrm:"Premium — $20 cho 12 tháng (chế độ kiểm tra)", checkoutUpg:"Nâng cấp lên Premium — $20 cho 12 tháng (chế độ kiểm tra). Ở chế độ kiểm tra, việc chuyển đổi diễn ra ngay và bắt đầu một năm mới.", payTestBtn:"Thanh toán — CHẾ ĐỘ KIỂM TRA",
    ccNote:"Chỉ thanh toán kiểm tra — thẻ này là thẻ kiểm tra công khai của Stripe. Không có gì bị tính phí.", packTitle:"Gói ngoại tuyến", packDesc:"Toàn bộ thư viện Scan This Item, lưu trên thiết bị này. Khi đã tải xuống, việc kiểm tra mã vạch hoạt động mà không cần internet.", packBtn:"Tải gói ngoại tuyến",
    packHave:"Gói ngoại tuyến trên thiết bị này: {n} sản phẩm · cập nhật {d}", packNone:"Chưa có gói ngoại tuyến trên thiết bị này.", packLocked:"Gói ngoại tuyến đi kèm gói Premium ($20/năm).", packFail:"Tải xuống thất bại — kiểm tra kết nối của bạn và thử lại.",
    histCapFree:"Gói miễn phí giữ 25 lần quét gần nhất và 5 ★ yêu thích của bạn.", histCapPremium:"Premium: lịch sử tới 300 lần quét, ★ yêu thích không giới hạn.", favCap:"Gói miễn phí giữ 5 ★ yêu thích — Premium biến chúng thành không giới hạn.", prodMissPremium:"Tìm theo tên trong toàn bộ thư viện là tính năng Premium — quét mã vạch vẫn miễn phí. Tạo tài khoản miễn phí để dùng thử Premium 7 ngày.",
    libSearching:"Đang tìm trong thư viện…", libNone:"Chưa có gì trong thư viện khớp với tên đó — hãy thử mã vạch.", offOfflineMiss:"Bạn đang ngoại tuyến và mã vạch đó không có trong gói ngoại tuyến của bạn. Nó sẽ được kiểm tra trực tiếp khi bạn trực tuyến trở lại." }
};
var LANG = "en";
var LANG_CODES = { en:"en-US", es:"es-ES", fr:"fr-FR", de:"de-DE", pt:"pt-PT", it:"it-IT", nl:"nl-NL", pl:"pl-PL", tr:"tr-TR", ru:"ru-RU", uk:"uk-UA", ar:"ar-SA", hi:"hi-IN", zh:"zh-CN", ja:"ja-JP", ko:"ko-KR", id:"id-ID", vi:"vi-VN" };
function t(k){ var d = I18N[LANG] || I18N.en; return d[k] || I18N.en[k] || k; }
var ALLERGEN_I18N = {
  es: { "Milk":["Leche","leche"], "Egg":["Huevo","huevo"], "Peanut":["Cacahuete","cacahuete"], "Tree Nuts":["Frutos de cáscara","frutos de cáscara"], "Soy":["Soja","soja"], "Wheat / Gluten":["Trigo / Gluten","trigo / gluten"], "Fish":["Pescado","pescado"], "Shellfish":["Marisco","marisco"], "Sesame":["Sésamo","sésamo"] },
  fr: { "Milk":["Lait","du lait"], "Egg":["Œuf","de l'œuf"], "Peanut":["Arachide","de l'arachide"], "Tree Nuts":["Fruits à coque","des fruits à coque"], "Soy":["Soja","de la soja"], "Wheat / Gluten":["Blé / Gluten","du blé / gluten"], "Fish":["Poisson","du poisson"], "Shellfish":["Fruits de mer","des fruits de mer"], "Sesame":["Sésame","du sésame"] },
  de: { "Milk":["Milch","Milch"], "Egg":["Ei","Ei"], "Peanut":["Erdnuss","Erdnuss"], "Tree Nuts":["Schalenfrüchte","Schalenfrüchte"], "Soy":["Soja","Soja"], "Wheat / Gluten":["Weizen / Gluten","Weizen / Gluten"], "Fish":["Fisch","Fisch"], "Shellfish":["Schalentiere","Schalentiere"], "Sesame":["Sesam","Sesam"] },
  pt: { "Milk":["Leite","leite"], "Egg":["Ovo","ovo"], "Peanut":["Amendoim","amendoim"], "Tree Nuts":["Frutos de casca rija","frutos de casca rija"], "Soy":["Soja","soja"], "Wheat / Gluten":["Trigo / Glúten","trigo / glúten"], "Fish":["Peixe","peixe"], "Shellfish":["Marisco","marisco"], "Sesame":["Sésamo","sésamo"] },
  it: { "Milk":["Latte","latte"], "Egg":["Uovo","uovo"], "Peanut":["Arachidi","arachidi"], "Tree Nuts":["Frutta a guscio","frutta a guscio"], "Soy":["Soia","soia"], "Wheat / Gluten":["Frumento / Glutine","frumento / glutine"], "Fish":["Pesce","pesce"], "Shellfish":["Crostacei e molluschi","crostacei e molluschi"], "Sesame":["Sesamo","sesamo"] },
  nl: { "Milk":["Melk","melk"], "Egg":["Ei","ei"], "Peanut":["Pinda","pinda"], "Tree Nuts":["Noten","noten"], "Soy":["Soja","soja"], "Wheat / Gluten":["Tarwe / Gluten","tarwe / gluten"], "Fish":["Vis","vis"], "Shellfish":["Schaaldieren","schaaldieren"], "Sesame":["Sesam","sesam"] },
  pl: { "Milk":["Mleko","mleko"], "Egg":["Jajko","jajko"], "Peanut":["Orzeszki ziemne","orzeszki ziemne"], "Tree Nuts":["Orzechy","orzechy"], "Soy":["Soja","soję"], "Wheat / Gluten":["Pszenica / Gluten","pszenicę / gluten"], "Fish":["Ryba","rybę"], "Shellfish":["Skorupiaki i mięczaki","skorupiaki i mięczaki"], "Sesame":["Sezam","sezam"] },
  tr: { "Milk":["Süt","süt"], "Egg":["Yumurta","yumurta"], "Peanut":["Yer fıstığı","yer fıstığı"], "Tree Nuts":["Sert kabuklu yemişler","sert kabuklu yemişler"], "Soy":["Soya","soya"], "Wheat / Gluten":["Buğday / Glüten","buğday / glüten"], "Fish":["Balık","balık"], "Shellfish":["Kabuklu deniz ürünleri","kabuklu deniz ürünleri"], "Sesame":["Susam","susam"] },
  ru: { "Milk":["Молоко","молоко"], "Egg":["Яйцо","яйцо"], "Peanut":["Арахис","арахис"], "Tree Nuts":["Древесные орехи","древесные орехи"], "Soy":["Соя","сою"], "Wheat / Gluten":["Пшеница / Глютен","пшеницу / глютен"], "Fish":["Рыба","рыбу"], "Shellfish":["Моллюски и ракообразные","моллюсков и ракообразных"], "Sesame":["Кунжут","кунжут"] },
  uk: { "Milk":["Молоко","молоко"], "Egg":["Яйце","яйце"], "Peanut":["Арахіс","арахіс"], "Tree Nuts":["Деревні горіхи","деревні горіхи"], "Soy":["Соя","сою"], "Wheat / Gluten":["Пшениця / Глютен","пшеницю / глютен"], "Fish":["Риба","рибу"], "Shellfish":["Молюски та ракоподібні","молюсків та ракоподібних"], "Sesame":["Кунжут","кунжут"] },
  ar: { "Milk":["حليب","حليب"], "Egg":["بيض","بيض"], "Peanut":["فول سوداني","فول سوداني"], "Tree Nuts":["مكسرات شجرية","مكسرات شجرية"], "Soy":["صويا","صويا"], "Wheat / Gluten":["قمح / غلوتين","قمح / غلوتين"], "Fish":["سمك","سمك"], "Shellfish":["محار","محار"], "Sesame":["سمسم","سمسم"] },
  hi: { "Milk":["दूध","दूध"], "Egg":["अंडा","अंडा"], "Peanut":["मूंगफली","मूंगफली"], "Tree Nuts":["पेड़ के मेवे","पेड़ के मेवे"], "Soy":["सोया","सोया"], "Wheat / Gluten":["गेहूं / ग्लूटेन","गेहूं / ग्लूटेन"], "Fish":["मछली","मछली"], "Shellfish":["शेलफ़िश","शेलफ़िश"], "Sesame":["तिल","तिल"] },
  zh: { "Milk":["牛奶","牛奶"], "Egg":["鸡蛋","鸡蛋"], "Peanut":["花生","花生"], "Tree Nuts":["树坚果","树坚果"], "Soy":["大豆","大豆"], "Wheat / Gluten":["小麦 / 麸质","小麦 / 麸质"], "Fish":["鱼","鱼"], "Shellfish":["贝类","贝类"], "Sesame":["芝麻","芝麻"] },
  ja: { "Milk":["牛乳","牛乳"], "Egg":["卵","卵"], "Peanut":["落花生","落花生"], "Tree Nuts":["木の実","木の実"], "Soy":["大豆","大豆"], "Wheat / Gluten":["小麦 / グルテン","小麦 / グルテン"], "Fish":["魚","魚"], "Shellfish":["甲殻類・貝類","甲殻類・貝類"], "Sesame":["ごま","ごま"] },
  ko: { "Milk":["우유","우유"], "Egg":["달걀","달걀"], "Peanut":["땅콩","땅콩"], "Tree Nuts":["견과류","견과류"], "Soy":["대두","대두"], "Wheat / Gluten":["밀 / 글루텐","밀 / 글루텐"], "Fish":["생선","생선"], "Shellfish":["갑각류·조개류","갑각류·조개류"], "Sesame":["참깨","참깨"] },
  id: { "Milk":["Susu","susu"], "Egg":["Telur","telur"], "Peanut":["Kacang tanah","kacang tanah"], "Tree Nuts":["Kacang pohon","kacang pohon"], "Soy":["Kedelai","kedelai"], "Wheat / Gluten":["Gandum / Gluten","gandum / gluten"], "Fish":["Ikan","ikan"], "Shellfish":["Kerang","kerang"], "Sesame":["Wijen","wijen"] },
  vi: { "Milk":["Sữa","sữa"], "Egg":["Trứng","trứng"], "Peanut":["Đậu phộng","đậu phộng"], "Tree Nuts":["Hạt cây","hạt cây"], "Soy":["Đậu nành","đậu nành"], "Wheat / Gluten":["Lúa mì / Gluten","lúa mì / gluten"], "Fish":["Cá","cá"], "Shellfish":["Động vật có vỏ","động vật có vỏ"], "Sesame":["Mè","mè"] }
};
function aName(a, sentence){ var m = ALLERGEN_I18N[LANG]; if (m && m[a]) return sentence ? m[a][1] : m[a][0]; return sentence ? String(a).toLowerCase() : a; }

function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }

/* ============ THEMES ============ */
var THEMES = ["clean", "scanner", "big"];
function sanitizeTheme(v){ return THEMES.indexOf(v) !== -1 ? v : "clean"; }

/* ============ FOOD ANALYZER DATA ============ */
var FOOD_FLAGS = [
 { label:"High Fructose Corn Syrup", rx:/high fructose corn syrup/i, level:"flag", reason:"Heavily processed added sugar." },
 { label:"Partially Hydrogenated Oil (trans fat)", rx:/partially hydrogenated/i, level:"flag", reason:"The main source of artificial trans fat — removed from the food supply in many countries." },
 { label:"Trans Fat", rx:/trans (fat|fatty)/i, level:"flag", reason:"Artificial trans fat — restricted or banned in many countries." },
 { label:"Sodium Nitrite", rx:/sodium nitrite/i, level:"flag", reason:"Cured-meat preservative." },
 { label:"Sodium Nitrate", rx:/sodium nitrate/i, level:"flag", reason:"Cured-meat preservative." },
 { label:"BHA", rx:/butylated hydroxyanisole|\bbha\b/i, level:"flag", reason:"Artificial preservative — restricted in some countries." },
 { label:"BHT", rx:/butylated hydroxytoluene|\bbht\b/i, level:"flag", reason:"Artificial preservative." },
 { label:"TBHQ", rx:/\btbhq\b|tert-butylhydroquinone/i, level:"flag", reason:"Artificial preservative." },
 { label:"Propyl Gallate", rx:/propyl gallate/i, level:"flag", reason:"Artificial preservative." },
 { label:"Titanium Dioxide", rx:/titanium dioxide/i, level:"flag", reason:"White color additive — banned as a food additive in the EU over safety concerns." },
 { label:"Potassium Bromate", rx:/potassium bromate/i, level:"flag", reason:"Flour additive banned in many countries." },
 { label:"Aspartame", rx:/aspartame/i, level:"careful", reason:"Artificial sweetener." },
 { label:"Sucralose", rx:/sucralose/i, level:"careful", reason:"Artificial sweetener." },
 { label:"Acesulfame Potassium", rx:/acesulfame/i, level:"careful", reason:"Artificial sweetener." },
 { label:"Saccharin", rx:/saccharin/i, level:"careful", reason:"Artificial sweetener." },
 { label:"Red 40", rx:/red 40|allura red/i, level:"careful", reason:"Artificial color." },
 { label:"Yellow 5", rx:/yellow 5|tartrazine/i, level:"careful", reason:"Artificial color — some people are sensitive to it." },
 { label:"Yellow 6", rx:/yellow 6|sunset yellow/i, level:"careful", reason:"Artificial color." },
 { label:"Blue 1", rx:/blue 1|brilliant blue/i, level:"careful", reason:"Artificial color." },
 { label:"Blue 2", rx:/blue 2|indigo carmine/i, level:"careful", reason:"Artificial color." },
 { label:"Caramel Color", rx:/caramel colou?r/i, level:"careful", reason:"Artificial color." },
 { label:"MSG (monosodium glutamate)", rx:/monosodium glutamate|\bmsg\b/i, level:"careful", reason:"Flavor enhancer — some people are sensitive to it." },
 { label:"Sodium Benzoate", rx:/sodium benzoate/i, level:"careful", reason:"Common preservative." },
 { label:"Potassium Sorbate", rx:/potassium sorbate/i, level:"careful", reason:"Common preservative." },
 { label:"Calcium Propionate", rx:/calcium propionate/i, level:"careful", reason:"Common preservative (mold inhibitor)." },
 { label:"Carrageenan", rx:/carrageenan/i, level:"careful", reason:"Thickener — some people report digestive sensitivity." },
 { label:"Propylene Glycol", rx:/propylene glycol/i, level:"careful", reason:"Synthetic additive used to keep food moist." },
 { label:"Phosphoric Acid / Phosphates", rx:/phosphoric acid|sodium phosphate|dicalcium phosphate/i, level:"careful", reason:"Phosphate additive common in colas and processed foods." },
 { label:"Polysorbate", rx:/polysorbate/i, level:"careful", reason:"Synthetic emulsifier." },
 { label:"Artificial Flavor", rx:/artificial flavou?r/i, level:"careful", reason:"Lab-made flavoring." },
 { label:"Sugar Alcohols", rx:/erythritol|sorbitol|maltitol|\bxylitol\b/i, level:"careful", reason:"Sugar alcohol sweeteners — can cause digestive upset in larger amounts." },
 { label:"Caffeine", rx:/caffeine/i, level:"careful", reason:"Stimulant added to drinks and some foods." },
 { label:"Palm Oil", rx:/palm (kernel )?oil/i, level:"careful", reason:"High in saturated fat." }
];
var SUGAR_NAMES = ["high fructose corn syrup","fruit juice concentrate","brown rice syrup","cane sugar","brown sugar","invert sugar","barley malt","malt syrup","rice syrup","maple syrup","cane juice","corn syrup","dextrose","maltodextrin","fructose","glucose","sucrose","molasses","agave","honey","turbinado","demerara","sorghum","sugar"];
var ALLERGENS = [
 { name:"Milk", rx:/\bmilk\b|whey|casein|lactose|\bbutter\b|\bcream\b|cheese|yogurt|yoghurt|\bghee\b/i },
 { name:"Egg", rx:/\beggs?\b|albumin|mayonnaise|lysozyme/i },
 { name:"Peanut", rx:/peanut/i },
 { name:"Tree Nuts", rx:/almond|walnut|cashew|hazelnut|pecan|pistachio|macadamia|brazil nut|coconut|chestnut|pine nut/i },
 { name:"Soy", rx:/\bsoy\b|soya|soybean|tofu|edamame/i },
 { name:"Wheat / Gluten", rx:/wheat|gluten|barley|\brye\b|semolina|spelt/i },
 { name:"Fish", rx:/\bfish\b|anchov|salmon|\btuna\b|\bcod\b|sardine|mackerel/i },
 { name:"Shellfish", rx:/shellfish|shrimp|crab|lobster|\bclam|oyster|scallop|mussel/i },
 { name:"Sesame", rx:/sesame|tahini/i }
];
var ALLERGEN_NAMES = ALLERGENS.map(function(a){ return a.name; });
/* ============ STRUCTURED ALLERGEN DATA (Open Food Facts tags) ============
   Ingredient TEXT alone is not enough: some OFF entries carry a thin
   ingredient list ("sugar, palm oil") while the structured allergen
   tags name milk / nuts / soy. Reading only the text printed a false
   "None of the big-9 allergens were found" — the worst failure for an
   allergy app. These helpers map OFF tags ("en:milk") onto the app's
   big-9 names and merge them with the text parse. */
var ALLERGEN_TAG_MAP = {
  "milk":"Milk", "eggs":"Egg", "egg":"Egg",
  "peanuts":"Peanut", "peanut":"Peanut",
  "nuts":"Tree Nuts", "almonds":"Tree Nuts", "hazelnuts":"Tree Nuts", "walnuts":"Tree Nuts",
  "cashew-nuts":"Tree Nuts", "pecan-nuts":"Tree Nuts", "pistachios":"Tree Nuts",
  "macadamia-nuts":"Tree Nuts", "brazil-nuts":"Tree Nuts", "chestnuts":"Tree Nuts", "pine-nuts":"Tree Nuts",
  "soybeans":"Soy", "soy":"Soy", "soya":"Soy",
  "gluten":"Wheat / Gluten", "wheat":"Wheat / Gluten",
  "fish":"Fish",
  "crustaceans":"Shellfish", "crustacean":"Shellfish", "shellfish":"Shellfish", "molluscs":"Shellfish", "mollusks":"Shellfish",
  "sesame-seeds":"Sesame", "sesame":"Sesame"
};
function allergensFromText(text){
  var raw = " " + String(text || "") + " ", out = [], i;
  for (i = 0; i < ALLERGENS.length; i++){ if (ALLERGENS[i].rx.test(raw)) out.push(ALLERGENS[i].name); }
  return out;
}
function allergensFromTags(tags){
  var found = [];
  if (!Array.isArray(tags)) return found;
  tags.forEach(function(tg){
    var key = String(tg || "").trim().toLowerCase().replace(/^[a-z]{2}:/, "");
    var name = ALLERGEN_TAG_MAP[key];
    if (name && found.indexOf(name) === -1) found.push(name);
  });
  return ALLERGEN_NAMES.filter(function(n){ return found.indexOf(n) !== -1; });
}
function mergeAllergenLists(a, b){
  var seen = [];
  [a, b].forEach(function(list){
    if (!Array.isArray(list)) return;
    list.forEach(function(n){ if (ALLERGEN_NAMES.indexOf(n) !== -1 && seen.indexOf(n) === -1) seen.push(n); });
  });
  return ALLERGEN_NAMES.filter(function(n){ return seen.indexOf(n) !== -1; });
}
/* All structured allergen tags on an OFF product: allergens_tags plus
   allergens_from_ingredients (array, or a comma-separated string). */
function offAllergenTags(prod){
  var tags = [];
  if (!prod) return tags;
  if (Array.isArray(prod.allergens_tags)) tags = tags.concat(prod.allergens_tags);
  var afi = prod.allergens_from_ingredients;
  if (Array.isArray(afi)) tags = tags.concat(afi);
  else if (typeof afi === "string" && afi.trim()) tags = tags.concat(afi.split(",").map(function(s){ return s.trim(); }));
  return tags;
}
var SAMPLES = {
  candy: "Sugar, Corn Syrup, High Fructose Corn Syrup, Modified Corn Starch, Citric Acid, Natural and Artificial Flavors, Red 40, Yellow 5, Yellow 6, Blue 1, Carnauba Wax.",
  soda: "Carbonated Water, High Fructose Corn Syrup, Caramel Color, Phosphoric Acid, Natural Flavors, Caffeine.",
  yogurt: "Cultured Grade A Milk, Live Active Cultures (L. Bulgaricus, S. Thermophilus, B. Lactis)."
};
var SAMPLE_NAMES = { candy:{ en:"Candy", es:"Dulce" }, soda:{ en:"Soda", es:"Refresco" }, yogurt:{ en:"Plain Yogurt", es:"Yogur natural" } };
function sampleName(key){ if (!key) return t("pastedLbl"); var n = SAMPLE_NAMES[key]; return n ? (n[LANG] || n.en) : t("pastedLbl"); }
/* ============ STARTER PRODUCTS (name search — same door as scan) ============ */
var PRODUCTS = [
 { key:"cola", swap:"soda", name:{ en:"Cola Soda", es:"Refresco de Cola" }, aka:["cola","coke","soda","pop","soft drink"], ingredients: SAMPLES.soda },
 { key:"gummy", swap:"candy", name:{ en:"Gummy Candy", es:"Gomitas" }, aka:["gummy","gummies","candy","sweets"], ingredients: SAMPLES.candy },
 { key:"yogurt", swap:null, name:{ en:"Plain Yogurt", es:"Yogur Natural" }, aka:["yogurt","yoghurt"], ingredients: SAMPLES.yogurt },
 { key:"chocbar", swap:"chocolate", name:{ en:"Chocolate Bar", es:"Barra de Chocolate" }, aka:["chocolate bar","chocolate","candy bar"], ingredients:"Glucose Syrup, Sugar, Palm Oil, Cocoa Butter, Skim Milk Powder, Cocoa Mass, Lactose, Milk Fat, Whey Powder, Soy Lecithin, Salt, Artificial Flavor." },
 { key:"chips", swap:"chips", name:{ en:"Potato Chips", es:"Papas Fritas" }, aka:["potato chips","chips","crisps"], ingredients:"Potatoes, Sunflower Oil, Salt." },
 { key:"energy", swap:null, name:{ en:"Energy Drink", es:"Bebida Energética" }, aka:["energy drink","energy"], ingredients:"Carbonated Water, Sucrose, Glucose, Citric Acid, Taurine, Caffeine, Natural and Artificial Flavors, Caramel Color, Vitamin B12." },
 { key:"cereal", swap:null, name:{ en:"Breakfast Cereal", es:"Cereal de Desayuno" }, aka:["cereal","breakfast cereal","corn flakes"], ingredients:"Sugar, Corn Flour, Wheat Flour, Whole Grain Oat Flour, Maltodextrin, Corn Syrup, Salt, Caramel Color, BHT." },
 { key:"peanutbutter", swap:null, name:{ en:"Peanut Butter", es:"Mantequilla de Maní" }, aka:["peanut butter"], ingredients:"Peanuts, Palm Oil, Salt, Molasses." },
 { key:"oj", swap:null, name:{ en:"Orange Juice", es:"Jugo de Naranja" }, aka:["orange juice","oj","juice"], ingredients:"Orange Juice." },
 { key:"noodles", swap:null, name:{ en:"Instant Noodles", es:"Fideos Instantáneos" }, aka:["instant noodles","noodles","ramen"], ingredients:"Wheat Flour, Palm Oil, Salt, Soy Sauce (Soybean, Wheat), Sugar, Monosodium Glutamate, Garlic Powder, Sodium Benzoate." }
];
function findProduct(query){
  var q = String(query || "").trim().toLowerCase();
  if (q.length < 2) return null;
  var qw = q.split(/\s+/);
  for (var i = 0; i < PRODUCTS.length; i++){
    var p = PRODUCTS[i], names = [p.name.en.toLowerCase(), p.name.es.toLowerCase()].concat(p.aka);
    for (var j = 0; j < names.length; j++){
      var pw = names[j].split(/\s+/);
      var queryIsPrefix = qw.every(function(w){ return pw.some(function(x){ return x.indexOf(w) === 0; }); });
      var nameInQuery = pw.every(function(w){ return qw.indexOf(w) !== -1; });
      if (queryIsPrefix || nameInQuery) return p;
    }
  }
  return null;
}
function productName(p){ return p.name[LANG] || p.name.en; }
function analyzeFood(text, extra){
  var raw = " " + String(text || "") + " ";
  var flags = [], i;
  for (i = 0; i < FOOD_FLAGS.length; i++){ if (FOOD_FLAGS[i].rx.test(raw)) flags.push(FOOD_FLAGS[i]); }
  var work = raw.toLowerCase(), sugars = [];
  for (i = 0; i < SUGAR_NAMES.length; i++){
    var nm = SUGAR_NAMES[i];
    if (work.indexOf(nm) !== -1){ sugars.push(nm); work = work.split(nm).join(" "); }
  }
  sugars = sugars.filter(function(s){ return s !== "high fructose corn syrup"; });
  var allergens = allergensFromText(text);
  /* Allergen data counts as CHECKED when the caller parsed a real
     ingredient list (pasted label / built-in product) — the default —
     or when the caller passes an explicit flag. OFF flows pass false
     whenever the product carries no allergens_tags field at all: OFF
     ingredient text can be partial, so an unchecked product must
     never earn the "none found" all-clear on partial data. */
  var allergensChecked = !!String(text || "").trim();
  if (extra){
    if (Array.isArray(extra.allergens)) allergens = mergeAllergenLists(allergens, extra.allergens);
    if (typeof extra.allergensChecked === "boolean") allergensChecked = extra.allergensChecked;
  }
  var score = 0;
  flags.forEach(function(f){ score += (f.level === "flag" ? 2 : 1); });
  score += Math.min(sugars.length, 3);
  var verdict = score === 0 ? "clean" : (score <= 4 ? "some" : "many");
  var FAT_LABELS = { "Partially Hydrogenated Oil (trans fat)":1, "Trans Fat":1, "Palm Oil":1 };
  var catAdd = 0, catFat = 0, hasHard = false, hasHFCS = false;
  flags.forEach(function(f){
    var pts = (f.level === "flag" ? 2 : 1);
    if (f.level === "flag") hasHard = true;
    if (f.label === "High Fructose Corn Syrup") { hasHFCS = true; return; }
    if (FAT_LABELS[f.label]) catFat += pts; else catAdd += pts;
  });
  var sugarCount = sugars.length + (hasHFCS ? 1 : 0);
  function lvl(pts, med, high){ return pts >= high ? 2 : (pts >= med ? 1 : 0); }
  var cats = {
    add:   { points: catAdd, level: lvl(catAdd, 1, 3) },
    sugar: { points: sugarCount, level: lvl(sugarCount, 1, 2) },
    fat:   { points: catFat, level: lvl(catFat, 1, 2) }
  };
  var out = { verdict: verdict, score: score, flags: flags, sugars: sugars, allergens: allergens,
           allergensChecked: allergensChecked,
           cats: cats, ingredients: parseIngredients(text) };
  /* Iron rides along ONLY when the caller read a real product record
     (barcode lookup): an object = the bar, null = the product listed
     no iron data. No key at all (pasted labels, samples) = no row. */
  if (extra && "iron" in extra) out.iron = extra.iron || null;
  /* Calories ride along under the same rule as iron: only when
     the caller read a real product record. */
  if (extra && "calories" in extra) out.calories = caloriesClean(extra.calories);
  /* Nutrition score rides along under the same rule as iron: only
     when the caller read a real product record. An object = the
     0-100 gauge, null = the record carried no usable score data. */
  if (extra && "nutriscore" in extra) out.nutriscore = nutriClean(extra.nutriscore);
  return out;
}

/* ============ INGREDIENT DICTIONARY ============ */
var FLAG_WHAT = {
 "High Fructose Corn Syrup":"A liquid sweetener made from corn starch.",
 "Partially Hydrogenated Oil (trans fat)":"A chemically hardened vegetable oil.",
 "Trans Fat":"A type of fat created by industrial processing.",
 "Sodium Nitrite":"A salt used to cure and color meats like ham and bacon.",
 "Sodium Nitrate":"A salt used to cure meats.",
 "BHA":"A lab-made preservative that keeps fats from going rancid.",
 "BHT":"A lab-made preservative that keeps fats from going rancid.",
 "TBHQ":"A lab-made preservative used in fried and packaged foods.",
 "Propyl Gallate":"A lab-made preservative that protects fats and oils.",
 "Titanium Dioxide":"A mineral powder used to make food look white.",
 "Potassium Bromate":"A chemical used to help bread dough rise.",
 "Aspartame":"A zero-calorie artificial sweetener, about 200 times sweeter than sugar.",
 "Sucralose":"A zero-calorie artificial sweetener made from sugar.",
 "Acesulfame Potassium":"A zero-calorie artificial sweetener, often blended with others.",
 "Saccharin":"One of the oldest artificial sweeteners.",
 "Red 40":"A lab-made red food color.",
 "Yellow 5":"A lab-made yellow food color (tartrazine).",
 "Yellow 6":"A lab-made orange-yellow food color.",
 "Blue 1":"A lab-made blue food color.",
 "Blue 2":"A lab-made blue food color.",
 "Caramel Color":"A brown color made by heating sugars, sometimes with chemicals.",
 "MSG (monosodium glutamate)":"A flavor enhancer that adds a savory (umami) taste.",
 "Sodium Benzoate":"A preservative that stops mold and bacteria, common in drinks.",
 "Potassium Sorbate":"A preservative that stops mold and yeast.",
 "Calcium Propionate":"A preservative that stops bread from molding.",
 "Carrageenan":"A seaweed extract used to thicken foods and drinks.",
 "Propylene Glycol":"A synthetic liquid that keeps food moist and carries flavors.",
 "Phosphoric Acid / Phosphates":"An acid and mineral additive common in colas and processed foods.",
 "Polysorbate":"A synthetic emulsifier that keeps oil and water mixed.",
 "Artificial Flavor":"A lab-made flavoring that imitates a natural taste.",
 "Sugar Alcohols":"Sweeteners like sorbitol and erythritol that the body absorbs slowly.",
 "Caffeine":"A natural stimulant found in coffee, tea and cacao — also added to drinks.",
 "Palm Oil":"An oil from palm fruit, used in many packaged foods."
};
var BENIGN = [
 { n:"Water", what:"Plain water — the base of most drinks and foods." },
 { n:"Salt", aka:"sodium chloride", what:"Common table salt, used for flavor and preserving." },
 { n:"Sugar", aka:"sucrose", what:"Common sugar — a sweetener. The analyzer counts it under added sugars." },
 { n:"Flour", aka:"wheat flour", what:"Ground grain used for baking. Wheat flour contains gluten." },
 { n:"Rice", what:"A staple grain eaten worldwide." },
 { n:"Oats", aka:"oat flour", what:"A whole grain, high in fiber." },
 { n:"Cocoa", aka:"cocoa powder", what:"Ground cacao — the base of chocolate flavor." },
 { n:"Vanilla", aka:"vanilla extract", what:"A flavoring from vanilla beans." },
 { n:"Citric Acid", what:"A natural acid from citrus fruit, used for tartness and preserving." },
 { n:"Baking Soda", aka:"sodium bicarbonate", what:"A leavening agent that helps dough rise." },
 { n:"Yeast", what:"A living culture that makes dough rise and ferments drinks." },
 { n:"Milk", what:"A common dairy ingredient — also a major allergen (see allergen card)." },
 { n:"Egg", aka:"eggs", what:"A common baking ingredient — also a major allergen (see allergen card)." },
 { n:"Butter", what:"A dairy fat made from cream." },
 { n:"Honey", what:"A natural sweetener made by bees. The analyzer counts it under added sugars." },
 { n:"Corn Starch", aka:"cornstarch modified corn starch modified food starch", what:"A thickener made from corn." },
 { n:"Sunflower Oil", what:"A common cooking oil from sunflower seeds." },
 { n:"Olive Oil", what:"A common cooking oil from olives." },
 { n:"Lemon Juice", what:"Juice from lemons — adds tartness and vitamin C." },
 { n:"Cinnamon", what:"A spice from tree bark." },
 { n:"Garlic Powder", aka:"garlic", what:"Dried, ground garlic used as a seasoning." },
 { n:"Potatoes", aka:"potato", what:"A starchy vegetable — the base of chips and fries." },
 { n:"Orange Juice", what:"Juice squeezed from oranges." },
 { n:"Taurine", what:"An amino acid naturally found in meat and fish, added to energy drinks." },
 { n:"Carnauba Wax", what:"A plant wax from palm leaves, used as a shiny coating on candy." }
];
function lookupIngredient(rawName){
  var name = String(rawName || "").trim();
  if (!name) return null;
  var probe = " " + name.replace(/\([^)]*\)/g, " ") + " ";
  var i;
  for (i = 0; i < FOOD_FLAGS.length; i++){
    if (FOOD_FLAGS[i].rx.test(probe)) return { name: FOOD_FLAGS[i].label, level: FOOD_FLAGS[i].level, what: FLAG_WHAT[FOOD_FLAGS[i].label] || "", reason: FOOD_FLAGS[i].reason };
  }
  for (i = 0; i < ALLERGENS.length; i++){
    if (ALLERGENS[i].rx.test(probe)) return { name: ALLERGENS[i].name, level: "allergen", what: t("allergenWhat"), reason: t("allergenReason").replace("{a}", aName(ALLERGENS[i].name, 1)) };
  }
  var low = name.toLowerCase();
  for (i = 0; i < BENIGN.length; i++){
    var b = BENIGN[i], bn = b.n.toLowerCase(), aka = (b.aka || "").toLowerCase();
    if (low === bn || low.indexOf(bn) !== -1 || (low.length >= 4 && bn.indexOf(low) !== -1) ||
        (aka && (low.indexOf(aka) !== -1 || aka.indexOf(low) !== -1)))
      return { name: b.n, level: "ok", what: b.what, reason: t("okReason") };
  }
  return { name: name, level: "unknown", what: t("unknownWhat"), reason: t("unknownReason") };
}
function ingredientCardHTML(info){
  if (!info) return "";
  var badge, cls;
  if (info.level === "flag") { badge = "⚠️ " + t("flaggedWord"); cls = "bad"; }
  else if (info.level === "careful") { badge = "⚠️ " + t("flaggedWord"); cls = "mid"; }
  else if (info.level === "allergen") { badge = "🤧 " + t("allergenWord"); cls = "alg"; }
  else if (info.level === "ok") { badge = "✅ " + t("okWord"); cls = "ok"; }
  else { badge = "❔ " + t("unknownWord"); cls = "unk"; }
  return '<div class="iname">' + esc(aName(info.name)) + '</div><span class="badge ' + cls + '">' + esc(badge) + '</span>' +
         (info.what ? '<p>' + esc(info.what) + '</p>' : '') +
         '<p class="ireason">' + esc(info.reason) + '</p>';
}
function parseIngredients(text){
  return String(text || "").split(/[,;]/).map(function(s){ return s.replace(/^ingredients\s*:/i, "").trim().replace(/\.$/, ""); })
    .filter(function(s){ return s.length > 0; }).slice(0, 40);
}

var SWAP_MAP = { soda:"swapSoda", candy:"swapCandy", chips:"swapChips", chocolate:"swapChoc" };
function swapSuggestion(r, sampleKey){
  var hasHardFlag = r.flags.some(function(f){ return f.level === "flag"; });
  if (!hasHardFlag && r.score < 4) return null;
  if (sampleKey && SWAP_MAP[sampleKey]) return t(SWAP_MAP[sampleKey]);
  var s = r.cats.sugar.level, a = r.cats.add.level, f = r.cats.fat.level;
  if (s >= a && s >= f && s > 0) return t("swapSugarGeneric");
  if (a >= f && a > 0) return t("swapAddGeneric");
  if (f > 0) return t("swapFatGeneric");
  return t("swapAddGeneric");
}

/* ============ FAMILY PROFILES (on-device only) ============ */
function sanitizeProfiles(list){
  var out = [];
  if (Array.isArray(list)) {
    list.slice(0, 3).forEach(function(p){
      if (!p) return;
      var al = Array.isArray(p.allergens) ? p.allergens.filter(function(a){ return ALLERGEN_NAMES.indexOf(a) !== -1; }) : [];
      out.push({ name: String(p.name || "").slice(0, 24), allergens: al });
    });
  }
  while (out.length < 3) out.push({ name: "", allergens: [] });
  return out;
}

/* ============ SPEECH (built-in, on-device) ============ */
function lvlWord(l){ return l === 2 ? t("lvlHigh") : (l === 1 ? t("lvlMed") : t("lvlLow")); }
function foodSpeechText(r){
  var parts = [];
  if (r.nutriscore && typeof r.nutriscore.score100 === "number") parts.push(t("nutriScore") + ": " + r.nutriscore.score100);
  var highs = [];
  if (r.cats.sugar.level === 2) highs.push(t("highSugar"));
  if (r.cats.add.level === 2) highs.push(t("highAdd"));
  if (r.cats.fat.level === 2) highs.push(t("highFat"));
  highs.slice(0, 2).forEach(function(h){ parts.push(h); });
  if (!highs.length && r.flags.length) parts.push(t("flaggedN").replace("{n}", String(r.flags.length)));
  if (!parts.length) parts.push(t("noFlags"));
  parts = parts.map(function(p){ return p.replace(/\.+$/, ""); });
  return parts.join(". ") + ".";
}
function speakText(text){
  try {
    var ss = null;
    if (typeof window !== "undefined" && window.speechSynthesis) ss = window.speechSynthesis;
    else if (typeof speechSynthesis !== "undefined") ss = speechSynthesis;
    if (!ss || typeof SpeechSynthesisUtterance === "undefined") return false;
    ss.cancel();
    var u = new SpeechSynthesisUtterance(text);
    var code = LANG_CODES[LANG] || "en-US";
    u.lang = code;
    if (ss.getVoices) {
      var vs = ss.getVoices(), pref = code.slice(0, 2);
      for (var i = 0; i < vs.length; i++){ if (vs[i].lang && vs[i].lang.toLowerCase().indexOf(pref) === 0) { u.voice = vs[i]; break; } }
    }
    ss.speak(u);
    return true;
  } catch (e) { return false; }
}

/* ============ SHARE ============ */
function buildShareText(r, opts){
  opts = opts || {};
  var lines = [ "Scan This Item — Food Scanning App", opts.foodName || t("pastedLbl"), "" ];
  if (r.nutriscore && typeof r.nutriscore.score100 === "number") lines.push(t(r.nutriscore.computed ? "nutriScoreComputed" : "nutriScore") + ": " + r.nutriscore.score100 + "/100");
  lines.push(t("catAdd") + ": " + lvlWord(r.cats.add.level));
  lines.push(t("catSugar") + ": " + lvlWord(r.cats.sugar.level));
  lines.push(t("catFat") + ": " + lvlWord(r.cats.fat.level));
  return lines.join("\n");
}

/* ============ RESULT HTML BUILDERS ============ */
/* Iron from an Open Food Facts product's nutriments, normalized to
   milligrams. OFF reports iron_100g / iron_serving in the unit named
   by iron_unit — most often grams (0.0027 g = 2.7 mg), sometimes mg.
   Returns { mg, basis: "serving"|"100g" } (serving preferred when the
   product gives serving data), or null when the product lists no
   usable iron value — the result then shows a plain not-listed line,
   never 0 mg and never an estimate. */
var IRON_DV_MG = 18; /* FDA adult daily value for iron */
function ironToMg(v, unit){
  if (typeof v !== "number" || !isFinite(v) || v <= 0) return null;
  var u = String(unit || "g").toLowerCase();
  if (u === "g") return v * 1000;
  if (u === "mg") return v;
  if (u === "µg" || u === "μg" || u === "ug" || u === "mcg") return v / 1000;
  return null;
}
function ironFromNutriments(nutr){
  if (!nutr || typeof nutr !== "object") return null;
  var mg = ironToMg(nutr.iron_serving, nutr.iron_unit);
  if (mg !== null) return { mg: Math.round(mg * 100) / 100, basis: "serving" };
  mg = ironToMg(nutr.iron_100g, nutr.iron_unit);
  if (mg === null && typeof nutr.iron === "number") mg = ironToMg(nutr.iron, "g"); /* legacy per-100g grams field */
  if (mg !== null) return { mg: Math.round(mg * 100) / 100, basis: "100g" };
  return null;
}
/* Calories from the same nutriments, normalized to whole kcal —
   the page-side mirror of the server's sfCaloriesFromNutriments.
   Preference order: the label's own kcal figures first (serving,
   then per 100 g), then the kJ figures converted at 4.184 kJ/kcal
   (serving, then per 100 g). Returns { kcal, per: "serving"|"100g" }
   or null when the product lists no usable energy value — never 0
   and never an estimate. */
function caloriesFromNutriments(nutr){
  if (!nutr || typeof nutr !== "object") return null;
  function fin(v, per){
    if (typeof v !== "number" || !isFinite(v) || v <= 0) return null;
    var kcal = Math.round(v);
    return kcal > 0 ? { kcal: kcal, per: per } : null;
  }
  var out = fin(nutr["energy-kcal_serving"], "serving");
  if (out) return out;
  out = fin(nutr["energy-kcal_100g"], "100g");
  if (out) return out;
  out = fin(typeof nutr["energy-kj_serving"] === "number" ? nutr["energy-kj_serving"] / 4.184 : null, "serving");
  if (out) return out;
  out = fin(typeof nutr["energy-kj_100g"] === "number" ? nutr["energy-kj_100g"] / 4.184 : null, "100g");
  return out;
}
/* Servings-per-container counts are only ever stated exactly:
   a whole number or an exact half, in the range (1, 1000] —
   the page-side mirror of the server's sfServingsExact. A
   count that cannot be stated exactly is refused, never
   rounded into existence. */
function servingsExact(q){
  if (typeof q !== "number" || !isFinite(q) || q <= 1 || q > 1000) return null;
  var whole = Math.round(q);
  if (Math.abs(q - whole) < 1e-9) return whole > 1 ? whole : null;
  var half = Math.round(q * 2) / 2;
  if (Math.abs(q - half) < 1e-9) return half > 1 ? half : null;
  return null;
}
/* Servings per container from the OFF record's own package
   figures (product_quantity / serving_quantity, numbers only,
   units must agree) — mirror of sfServingsPerContainer. */
function servingsPerContainer(prod){
  if (!prod || typeof prod !== "object") return null;
  var sq = prod.serving_quantity, pq = prod.product_quantity;
  if (typeof sq !== "number" || typeof pq !== "number" || !isFinite(sq) || !isFinite(pq) || sq <= 0 || pq <= 0) return null;
  var su = prod.serving_quantity_unit == null ? "" : String(prod.serving_quantity_unit).trim().toLowerCase();
  var pu = prod.product_quantity_unit == null ? "" : String(prod.product_quantity_unit).trim().toLowerCase();
  if (su !== pu) return null;
  return servingsExact(pq / sq);
}
/* Whole-package calories: the calories object with a pkg
   member { kcal, servings } attached when the record supports
   it — mirror of sfPackageFromProduct. */
function packageFromProduct(prod, cal){
  if (!cal || cal.per !== "serving") return cal;
  var servings = servingsPerContainer(prod);
  if (servings === null) return cal;
  var kcal = Math.round(cal.kcal * servings);
  if (!isFinite(kcal) || kcal <= 0) return cal;
  return { kcal: cal.kcal, per: cal.per, pkg: { kcal: kcal, servings: servings } };
}
/* The stored pkg member, normalized under the same rules as
   the serving value: finite kcal that rounds above 0 and an
   exact servings count, or the member is dropped entirely. */
function pkgClean(p){
  if (!p || typeof p !== "object" || typeof p.kcal !== "number" || !isFinite(p.kcal)) return null;
  var kcal = Math.round(p.kcal);
  if (kcal <= 0) return null;
  var servings = servingsExact(p.servings);
  if (servings === null) return null;
  return { kcal: kcal, servings: servings };
}
function caloriesClean(v){
  if (!v || typeof v !== "object" || typeof v.kcal !== "number" || !isFinite(v.kcal)) return null;
  var kcal = Math.round(v.kcal);
  if (kcal <= 0) return null;
  var out = { kcal: kcal, per: v.per === "serving" ? "serving" : "100g" };
  var pkg = pkgClean(v.pkg);
  if (pkg && out.per === "serving") out.pkg = pkg;
  return out;
}
function fmtMg(mg){
  if (mg >= 10) return String(Math.round(mg * 10) / 10).replace(/\.0$/, "");
  return String(Math.round(mg * 100) / 100);
}
/* ============ NUTRITION SCORE (0-100 gauge) ============
   Mirrors the Open Food Facts record: the record's own
   nutriscore_score (Nutri-Score points, about -15 best to +40
   worst) mapped linearly onto 0-100. When the record carries no
   points but its nutriments are present, the points are computed
   with the published Nutri-Score formula (points per 100 g for
   energy, sugars, saturated fat and sodium, minus points for
   fiber, protein and fruit/vegetable/nut content) and labeled as
   computed. Neither available = no score. The A-E grade is still
   derived for internal use only (chip colors); never displayed. */
function nutriMap100(points){ return Math.max(0, Math.min(100, Math.round((40 - points) / 55 * 100))); }
function nutriGradeFromPoints(score){
  return score <= -1 ? "a" : (score <= 2 ? "b" : (score <= 10 ? "c" : (score <= 18 ? "d" : "e")));
}
function nutriBandClass(score100){
  return score100 >= 75 ? "g-a" : (score100 >= 69 ? "g-b" : (score100 >= 55 ? "g-c" : (score100 >= 40 ? "g-d" : "g-e")));
}
function nutriClean(v){
  if (!v || typeof v.score100 !== "number" || !isFinite(v.score100)) return null;
  return { score100: Math.max(0, Math.min(100, Math.round(v.score100))), computed: v.computed === true,
           grade: (typeof v.grade === "string" && /^[a-e]$/.test(v.grade)) ? v.grade : "" };
}
function nutriPts(v, th){ var p = 0; for (var i = 0; i < th.length; i++) { if (v > th[i]) p++; } return p; }
function nutriScorePoints(nutr){
  if (!nutr || typeof nutr !== "object") return null;
  function num(v){ return (typeof v === "number" && isFinite(v) && v >= 0) ? v : null; }
  var kj = num(nutr["energy-kj_100g"]);
  if (kj === null) { var kcal = num(nutr["energy-kcal_100g"]); if (kcal !== null) kj = kcal * 4.184; }
  if (kj === null) kj = num(nutr.energy_100g);
  var sugars = num(nutr.sugars_100g), satfat = num(nutr["saturated-fat_100g"]);
  var sodium = num(nutr.sodium_100g);
  if (sodium !== null) sodium = sodium * 1000;
  if (sodium === null) { var salt = num(nutr.salt_100g); if (salt !== null) sodium = salt / 2.5 * 1000; }
  if (kj === null || sugars === null || satfat === null || sodium === null) return null;
  var fiber = num(nutr.fiber_100g) || 0, protein = num(nutr.proteins_100g) || 0;
  var fruit = num(nutr["fruits-vegetables-nuts-estimate-from-ingredients_100g"]) || 0;
  var neg = nutriPts(kj, [335, 670, 1005, 1340, 1675, 2010, 2345, 2680, 3015, 3350])
          + nutriPts(sugars, [4.5, 9, 13.5, 18, 22.5, 27, 31, 36, 40, 45])
          + nutriPts(satfat, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
          + nutriPts(sodium, [90, 180, 270, 360, 450, 540, 630, 720, 810, 900]);
  var fiberPts = nutriPts(fiber, [0.9, 1.9, 2.8, 3.7, 4.7]);
  var fruitPts = fruit > 80 ? 5 : (fruit > 60 ? 2 : (fruit > 40 ? 1 : 0));
  var proteinPts = nutriPts(protein, [1.6, 3.2, 4.8, 6.4, 8.0]);
  var pos = fiberPts + fruitPts + ((neg >= 11 && fruitPts < 5) ? 0 : proteinPts);
  return neg - pos;
}
function nutriScoreFromProduct(prod){
  if (!prod) return null;
  var pts = null, computed = false;
  if (typeof prod.nutriscore_score === "number" && isFinite(prod.nutriscore_score)) pts = prod.nutriscore_score;
  else if (prod.nutriscore_data && typeof prod.nutriscore_data.score === "number" && isFinite(prod.nutriscore_data.score)) pts = prod.nutriscore_data.score;
  if (pts === null) { pts = nutriScorePoints(prod.nutriments); computed = pts !== null; }
  if (pts === null) return null;
  return { score100: nutriMap100(pts), computed: computed, grade: nutriGradeFromPoints(pts) };
}
function nutriScoreHTML(ns){
  if (!ns) return '<div class="scale nsbar"><div class="slabel"><span>' + esc(t("nutriScore")) + '</span></div><p class="none" style="margin:0">' + esc(t("allergensIncomplete")) + '</p></div>';
  var ang = (-90 + ns.score100 * 1.8).toFixed(1);
  return '<div class="scale nsbar"><div class="slabel"><span>' + esc(t(ns.computed ? "nutriScoreComputed" : "nutriScore")) + '</span><span class="lvl">' + ns.score100 + '/100</span></div>'
    + '<div class="nsgaugebox"><svg viewBox="0 0 200 118" aria-hidden="true">'
    + '<defs><linearGradient id="nsGaugeGrad" x1="0" y1="0" x2="1" y2="0">'
    + '<stop offset="0" stop-color="#e63e11"/><stop offset="0.35" stop-color="#ee8100"/><stop offset="0.62" stop-color="#fecb02"/><stop offset="1" stop-color="#038141"/>'
    + '</linearGradient></defs>'
    + '<path d="M 20 104 A 80 80 0 0 1 180 104" fill="none" stroke="url(#nsGaugeGrad)" stroke-width="18" stroke-linecap="round"/>'
    + '<line x1="100" y1="104" x2="100" y2="48" stroke="#263238" stroke-width="5" stroke-linecap="round" transform="rotate(' + ang + ' 100 104)"/>'
    + '<text x="100" y="90" text-anchor="middle" font-size="34" font-weight="800" fill="#16283f" style="paint-order:stroke" stroke="#ffffff" stroke-width="5">' + ns.score100 + '</text>'
    + '<circle cx="100" cy="104" r="8" fill="#263238"/>'
    + '</svg></div></div>';
}
function ironHTML(iron){
  if (!iron) return '<p class="none ironrow">' + esc(t("ironNone")) + '</p>';
  var pct = Math.round(iron.mg / IRON_DV_MG * 100);
  var fill = Math.max(2, Math.min(100, pct));
  var basis = iron.basis === "serving" ? t("ironPerServing") : t("ironPer100g");
  return '<div class="scale ironbar"><div class="slabel"><span>' + esc(t("iron")) + '</span><span class="lvl">' +
    esc(fmtMg(iron.mg)) + ' mg ' + esc(basis) + ' · ' + esc(t("ironDV").replace("{p}", String(pct))) + '</span></div>' +
    '<div class="track"><div class="fill" style="width:' + fill + '%"></div></div></div>';
}
/* The calories line: a plain label fact — the kcal number from our
   own computation (M5: rendered as a number, never a raw database
   string) plus the basis. No value = no line at all (unlike iron
   there is no "not listed" variant).
   Two factual additions ride on the same line/block:
   - Day share: the serving value as a whole-percent share of
     the standard 2,000-kcal reference day printed on US labels
     — arithmetic on the label number, nothing more. Serving-
     based lines only: a per-100 g figure is not a serving, and
     a share printed next to it would invite the wrong reading.
     A share that rounds to 0% adds nothing and is omitted.
   - Whole package: a second plain line with the package kcal
     and the exact servings count, only when the record carried
     a pkg member (see packageFromProduct). */
function caloriesHTML(cal){
  var c = caloriesClean(cal);
  if (!c) return "";
  var basis = c.per === "serving" ? t("caloriesPerServing") : t("caloriesPer100g");
  var html = '<p class="calrow">' + esc(t("calories")) + ': <b>' + String(c.kcal) + '</b> ' + esc(basis);
  if (c.per === "serving") {
    var pct = Math.round(c.kcal / 2000 * 100);
    if (pct > 0) html += ' · ' + esc(t("caloriesDayShare").replace("{p}", String(pct)));
  }
  html += '</p>';
  if (c.pkg) {
    html += '<p class="calrow">' + esc(t("caloriesWholePackage")) + ' (' + esc(t("caloriesServings").replace("{n}", String(c.pkg.servings))) + '): <b>' + String(c.pkg.kcal) + '</b></p>';
  }
  return html;
}
/* ============ BEAUTY SCORE (0-100, cosmetics — Dec 19, 2026) ============
   The cosmetics counterpart of the nutrition gauge, over the
   SAME visual. Start at 100 and subtract for ingredients flagged
   in our own dictionary (beauty-flags.json, fetched once at load;
   the embedded fallback below — the spec's named examples — is
   used until it arrives, or if it cannot be fetched). The INCI
   list is parsed HERE against the dictionary: Open Beauty Facts'
   own parsed allergen data is experimental (their warning) and
   is never trusted. Position matters: a flag in the first 5
   ingredients counts in full; after ingredient 15 it counts at
   half — a trace at the end of the list must not sink a product.
   Drying alcohols only count high in the list (first 5), where
   they are a main ingredient rather than a trace solvent.
   Recognised beneficial ingredients near the top add +3 each,
   and organic / vegan / cruelty-free style labels add +5; the
   total is capped at 100. No ingredient list = NO SCORE (null),
   never 0. Wording rule (owner): ingredients are "flagged by
   Scan This Item" — never "safe", "toxic" or "causes cancer". */
var SF_BEAUTY_DICT = null;
var SF_BEAUTY_DICT_FALLBACK = {
  categories: {
    formaldehyde: { label: "Formaldehyde releaser", cap: 50, why: "It preserves the product by slowly releasing small amounts of formaldehyde, which stops germs growing in it. Some people avoid it because formaldehyde is a known skin sensitiser and can irritate skin." },
    paraben: { label: "Parabens found", cap: 30, why: "Parabens are preservatives that stop mould and bacteria growing in the product. Some people avoid them because they can weakly mimic oestrogen in lab studies, and regulators limit which parabens — and how much of them — products may contain." },
    surfactant: { label: "Harsh cleanser", why: "A strong cleansing agent that strips oil very effectively. Some people avoid it because it can dry out skin and hair and irritate sensitive skin." },
    fragrance: { label: "Fragrance allergens", cap: 20, why: "A fragrance ingredient that has to be declared on EU labels because it is a known contact allergen. Some people avoid these because scented ingredients are a common cause of skin reactions." },
    alcohol: { label: "Drying alcohol", why: "A fast-drying alcohol used to make products feel light and help them spread and dry quickly. Some people avoid it high in an ingredient list because it can dry the skin out." },
    silicone: { label: "Silicones", cap: 8, why: "A silicone that coats hair and skin to make them feel smooth. Some people avoid it because it can build up and is slow to break down in the environment." },
    peg: { label: "Microplastic / PEG", why: "A plastic or PEG-based ingredient used to thicken, bind or give a product texture. Some people avoid these because they do not break down easily in the environment." }
  },
  labelBonus: { points: 5, tags: ["organic", "vegan", "cruelty-free", "ecocert", "cosmebio", "natrue"] },
  flags: [
    { names: ["DMDM Hydantoin"], category: "formaldehyde", points: 25 },
    { names: ["Quaternium-15"], category: "formaldehyde", points: 25 },
    { names: ["Imidazolidinyl Urea"], category: "formaldehyde", points: 25 },
    { names: ["Methylparaben"], category: "paraben", points: 15 },
    { names: ["Propylparaben"], category: "paraben", points: 15 },
    { names: ["Butylparaben"], category: "paraben", points: 15 },
    { names: ["Sodium Lauryl Sulfate"], category: "surfactant", points: 12 },
    { names: ["Ammonium Lauryl Sulfate"], category: "surfactant", points: 12 },
    { names: ["Parfum", "Fragrance", "Aroma"], category: "fragrance", points: 5 },
    { names: ["Limonene"], category: "fragrance", points: 5 },
    { names: ["Linalool"], category: "fragrance", points: 5 },
    { names: ["Citral"], category: "fragrance", points: 5 },
    { names: ["Eugenol"], category: "fragrance", points: 5 },
    { names: ["Alcohol Denat.", "Alcohol Denat", "Denatured Alcohol", "SD Alcohol", "SD Alcohol 40", "SD Alcohol 40-B"], category: "alcohol", points: 8, topOnly: true },
    { names: ["Isopropyl Alcohol", "Isopropanol", "Propan-2-ol"], category: "alcohol", points: 8, topOnly: true },
    { names: ["Dimethicone"], category: "silicone", points: 4 },
    { names: ["Cyclopentasiloxane"], category: "silicone", points: 4 },
    { names: ["Polyethylene"], category: "peg", points: 6 },
    { names: ["PEG-40"], category: "peg", points: 6, prefix: true },
    { names: ["PEG-100 Stearate"], category: "peg", points: 6 }
  ],
  beneficial: [
    { names: ["Glycerin", "Glycerine"], points: 3 },
    { names: ["Panthenol"], points: 3 },
    { names: ["Niacinamide"], points: 3 },
    { names: ["Ceramide NP"], points: 3 },
    { names: ["Hyaluronic Acid"], points: 3 },
    { names: ["Aloe Barbadensis"], points: 3, prefix: true }
  ]
};
function sfBeautyDict(){ return SF_BEAUTY_DICT || SF_BEAUTY_DICT_FALLBACK; }
(function loadBeautyDict(){
  if (typeof fetch !== "function") return;
  try {
    fetch("beauty-flags.json").then(function(r){ return r && r.ok ? r.json() : null; })
      .then(function(d){ if (d && d.categories && Array.isArray(d.flags) && Array.isArray(d.beneficial)) SF_BEAUTY_DICT = d; })
      .catch(function(){});
  } catch (e) {}
})();
function beautyNormName(s){
  return String(s || "").toUpperCase().replace(/\([^)]*\)/g, " ").replace(/[^A-Z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
function beautyParseIngredients(text){
  var raw = String(text || "").replace(/[\n;]/g, ",");
  if (!raw.trim()) return [];
  var parts = raw.split(","), out = [];
  for (var i = 0; i < parts.length; i++){
    var p = parts[i].replace(/^\s*ingredients?\s*[:.]\s*/i, "").replace(/\.\s*$/, "").trim();
    if (p) out.push({ raw: p.replace(/\s+/g, " "), norm: beautyNormName(p) });
  }
  return out;
}
function beautyNameMatches(norm, entry){
  var names = (entry && entry.names) || [];
  for (var i = 0; i < names.length; i++){
    var a = beautyNormName(names[i]);
    if (!a) continue;
    if (norm === a) return true;
    if (entry.prefix && norm.indexOf(a + " ") === 0) return true;
  }
  return false;
}
/* The scorer. Pure (the dictionary is a parameter) so the test
   suite can drive it against beauty-flags.json directly. Returns
   null when there is no ingredient list to score — the caller
   shows "No Score", never 0. */
function beautyScoreFromIngredients(ingredientsText, labelsTags, dict){
  var list = beautyParseIngredients(ingredientsText);
  if (!list.length) return null;
  dict = dict || sfBeautyDict();
  var cats = dict.categories || {};
  var buckets = {}, order = [];
  (dict.flags || []).forEach(function(entry){
    var meta = cats[entry.category] || { label: entry.category, why: "" };
    for (var i = 0; i < list.length; i++){
      if (!beautyNameMatches(list[i].norm, entry)) continue;
      if (entry.topOnly) {
        if (i < 5) {
          var b0 = buckets[entry.category];
          if (!b0) { b0 = buckets[entry.category] = { label: meta.label, why: meta.why, cap: meta.cap, names: [], points: 0 }; order.push(b0); }
          if (b0.names.indexOf(list[i].raw) === -1) b0.names.push(list[i].raw);
          b0.points += entry.points;
        }
        break;
      }
      var w = i >= 15 ? 0.5 : 1;
      var b = buckets[entry.category];
      if (!b) { b = buckets[entry.category] = { label: meta.label, why: meta.why, cap: meta.cap, names: [], points: 0 }; order.push(b); }
      if (b.names.indexOf(list[i].raw) === -1) b.names.push(list[i].raw);
      b.points += Math.round(entry.points * w);
      break;
    }
  });
  var total = 0;
  order.forEach(function(b){
    b.applied = (typeof b.cap === "number") ? Math.min(b.points, b.cap) : b.points;
    total += b.applied;
  });
  order.sort(function(a, b2){ return b2.applied - a.applied; });
  var posPoints = 0;
  (dict.beneficial || []).forEach(function(entry){
    for (var i = 0; i < list.length && i < 10; i++){
      if (beautyNameMatches(list[i].norm, entry)) { posPoints += entry.points || 3; break; }
    }
  });
  var labelBonus = 0, lb = dict.labelBonus;
  if (lb && Array.isArray(labelsTags) && labelsTags.length) {
    var joined = labelsTags.join(" ").toLowerCase();
    for (var li = 0; li < (lb.tags || []).length; li++){
      if (joined.indexOf(lb.tags[li]) !== -1) { labelBonus = lb.points || 5; break; }
    }
  }
  var score100 = Math.max(0, Math.min(100, Math.round(100 - total + posPoints + labelBonus)));
  return { score100: score100,
    flags: order.slice(0, 5).map(function(b){ return { label: b.label, names: b.names, points: b.applied, why: b.why }; }),
    posPoints: posPoints, labelBonus: labelBonus };
}
function beautyBandClass(score100){
  return score100 >= 80 ? "g-a" : (score100 >= 60 ? "g-b" : (score100 >= 40 ? "g-d" : "g-e"));
}
function beautyScoreHTML(bs){
  if (!bs) return '<div class="scale nsbar"><div class="slabel"><span>' + esc(t("beautyScore")) + '</span><span class="lvl">' + esc(t("beautyNoScore")) + '</span></div></div>';
  var ang = (-90 + bs.score100 * 1.8).toFixed(1);
  return '<div class="scale nsbar"><div class="slabel"><span>' + esc(t("beautyScore")) + '</span><span class="lvl">' + bs.score100 + '/100</span></div>'
    + '<div class="nsgaugebox"><svg viewBox="0 0 200 118" aria-hidden="true">'
    + '<defs><linearGradient id="bsGaugeGrad" x1="0" y1="0" x2="1" y2="0">'
    + '<stop offset="0" stop-color="#e63e11"/><stop offset="0.35" stop-color="#ee8100"/><stop offset="0.62" stop-color="#fecb02"/><stop offset="1" stop-color="#038141"/>'
    + '</linearGradient></defs>'
    + '<path d="M 20 104 A 80 80 0 0 1 180 104" fill="none" stroke="url(#bsGaugeGrad)" stroke-width="18" stroke-linecap="round"/>'
    + '<line x1="100" y1="104" x2="100" y2="48" stroke="#263238" stroke-width="5" stroke-linecap="round" transform="rotate(' + ang + ' 100 104)"/>'
    + '<text x="100" y="90" text-anchor="middle" font-size="34" font-weight="800" fill="#16283f" style="paint-order:stroke" stroke="#ffffff" stroke-width="5">' + bs.score100 + '</text>'
    + '<circle cx="100" cy="104" r="8" fill="#263238"/>'
    + '</svg></div></div>';
}
function beautyFlagsHTML(bs){
  if (!bs || !bs.flags.length) return "";
  var html = '<h4 style="margin:10px 0 4px">' + esc(t("flagsTitle")) + "</h4>";
  bs.flags.forEach(function(f){
    html += '<details style="margin:2px 0"><summary style="cursor:pointer;font-weight:600">' + esc(f.label) + " — " + esc(f.names.join(", ")) + "</summary>"
      + '<p style="margin:4px 0 8px;font-weight:400">' + esc(f.why) + " " + esc(t("beautyDisclaimer")) + "</p></details>";
  });
  return html;
}
function scaleBarHTML(label, level, posPct){
  var pct = (typeof posPct === "number") ? posPct : (level === 2 ? 92 : (level === 1 ? 52 : 10));
  return '<div class="scale"><div class="slabel"><span>' + esc(label) + '</span><span class="lvl">' + esc(lvlWord(level)) + '</span></div>' +
         '<div class="track"><div class="mark" style="left:' + pct + '%"></div></div>' +
         '<div class="ends"><span>' + esc(t("saferEnd")) + '</span><span>' + esc(t("riskEnd")) + '</span></div></div>';
}
function foodResultHTML(r, opts){
  /* BASIC-ONLY result (Dec 2026 redesign): mirror the public Open Food
     Facts record only — gauge, calories, ingredients, category bars,
     iron, the label-data stamp and the source link. No verdict stamps,
     no 0-10 score, no flag/allergen judgment sections, no swap
     suggestions. */
  opts = opts || {};
  var html = "";
  if (opts.foodName) html += '<div class="vitem" style="font-weight:700;margin-bottom:6px">' + esc(opts.foodName) + (opts.brand ? ' <span style="font-weight:400">· ' + esc(opts.brand) + '</span>' : '') + '</div>';
  if ("nutriscore" in r) html += nutriScoreHTML(r.nutriscore);
  if ("calories" in r) html += caloriesHTML(r.calories);
  html += '<div style="margin-top:10px"><button type="button" id="btnShareScore">📤 ' + esc(t("refShareScore")) + '</button></div>';
  if (r.ingredients && r.ingredients.length) {
    html += '<h3>' + esc(t("ingListTitle")) + '</h3><div class="ingchips">';
    r.ingredients.forEach(function(ing){
      /* M5 (audit, Dec 5, 2026): the ingredient text is the chip's
         TEXT only — never an HTML attribute. OFF ingredient text
         can contain quotes, and esc() does not escape quotes, so
         an attribute here was a stored injection path. runFood
         hands the text to each chip as a DOM property instead. */
      /* Chip colors restored (Tom, Dec 7, 2026): the same flag lookup
         the tap-card uses colors the chip itself — red for flagged,
         amber for careful, purple for declared allergens; ok/unknown
         stay plain. The class comes only from our fixed level set,
         never from ingredient text, so the M5 rule still holds. */
      var info = lookupIngredient(ing);
      var cls = "";
      if (info) {
        if (info.level === "flag") cls = " bad";
        else if (info.level === "careful") cls = " mid";
        else if (info.level === "allergen") cls = " alg";
      }
      html += '<button type="button" class="ingchip' + cls + '">' + esc(ing) + '</button>';
    });
    html += '</div><div class="ingcard" id="ingCardSlot"></div>';
  }
  html += scaleBarHTML(t("catAdd"), r.cats.add.level);
  html += scaleBarHTML(t("catSugar"), r.cats.sugar.level);
  html += scaleBarHTML(t("catFat"), r.cats.fat.level);
  if ("iron" in r) html += ironHTML(r.iron);
  html += '<p class="basisnote">' + esc(t("basisNote")) + '</p>';
  if (opts.sourceUrl) html += '<p class="srcline">' + esc(t("sourceLbl")) + ': <a href="' + esc(opts.sourceUrl) + '" target="_blank" rel="noopener">Open Food Facts</a></p>';
  return html;
}
/* ============ PAGE WIRING ============ */
if (typeof document !== "undefined") {
  function storeGet(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }
  function storeSet(k, v){ try { localStorage.setItem(k, v); } catch (e) {} }
  /* theme */
  var theme = sanitizeTheme(storeGet("safeCheckTheme") || "clean");
  function applyTheme(name){
    theme = sanitizeTheme(name);
    document.documentElement.setAttribute("data-theme", theme);
    storeSet("safeCheckTheme", theme);
    document.getElementById("styA").className = theme === "clean" ? "on" : "";
    document.getElementById("styB").className = theme === "scanner" ? "on" : "";
    document.getElementById("styC").className = theme === "big" ? "on" : "";
  }
  document.getElementById("styA").addEventListener("click", function(){ applyTheme("clean"); });
  document.getElementById("styB").addEventListener("click", function(){ applyTheme("scanner"); });
  document.getElementById("styC").addEventListener("click", function(){ applyTheme("big"); });
  /* region — which Open Food Facts instance barcode lookups try first */
  var REGIONS = ["us", "ca", "au", "uk", "fr", "de", "es", "world"];
  function sanitizeRegion(v){ return REGIONS.indexOf(v) !== -1 ? v : "world"; }
  var region = sanitizeRegion(storeGet("safeCheckRegion") || "world");
  var regionSel = document.getElementById("region");
  regionSel.value = region;
  regionSel.addEventListener("change", function(ev){
    region = sanitizeRegion(ev.target.value);
    regionSel.value = region;
    storeSet("safeCheckRegion", region);
  });
  /* food analyzer */
  var lastFood = null;
  function runFood(sampleKey, foodName, extra){
    var r = analyzeFood(document.getElementById("foodText").value, extra || null);
    lastFood = { r: r, sampleKey: sampleKey || null, foodName: foodName || sampleName(sampleKey), extra: extra || null };
    var box = document.getElementById("foodResult");
    box.innerHTML = foodResultHTML(r, { sampleKey: sampleKey, foodName: lastFood.foodName, brand: extra && extra.brand ? extra.brand : "", sourceUrl: extra && extra.sourceUrl ? extra.sourceUrl : "" });
    box.className = "fresult show";
    var lb = document.getElementById("btnListenFood");
    if (lb) lb.addEventListener("click", function(){ speakText(foodSpeechText(r)); });
    var sb = document.getElementById("btnShareFood");
    if (sb) sb.addEventListener("click", shareFood);
    var ssb = document.getElementById("btnShareScore");
    if (ssb) ssb.addEventListener("click", shareScore);
    box.querySelectorAll(".ingchip").forEach(function(chip, ci){
      /* M5: ingredient text travels as a DOM property (dataset),
         never through an HTML attribute — see foodResultHTML. */
      chip.dataset.ing = (r.ingredients && r.ingredients[ci]) || "";
      chip.addEventListener("click", function(){
        var slot = document.getElementById("ingCardSlot");
        if (!slot) return;
        slot.innerHTML = ingredientCardHTML(lookupIngredient(chip.dataset.ing));
        slot.className = "ingcard show";
        slot.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    });
    return r;
  }
  /* ============ SCAN HISTORY + FAVORITES (this device only) ============
     Every barcode lookup (library hit or live) is recorded here with
     the product name, barcode, nutrition grade and time. Stored only in
     this browser — no account, nothing leaves the device. */
  var HIST_KEY = "sfHistoryV1";
  function loadHistory(){
    try { var a = JSON.parse(storeGet(HIST_KEY) || "[]"); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function saveHistory(a){ storeSet(HIST_KEY, JSON.stringify(a)); }
  function recordScan(code, name, r){
    if (!r) return;
    var a = loadHistory();
    a.unshift({ code: String(code || ""), name: String(name || ""), nscore: (r.nutriscore && typeof r.nutriscore.score100 === "number") ? r.nutriscore.score100 : null, ts: Date.now(), fav: false });
    /* Free keeps the last 25 scans; Premium keeps 300. Favorites are
       never trimmed to make room. */
    var cap = (typeof sfIsPremium === "function" && sfIsPremium()) ? 300 : 25;
    for (var i = a.length - 1; i >= 0 && a.length > cap; i--) { if (!a[i].fav) a.splice(i, 1); }
    saveHistory(a);
    renderHistory();
  }
  function renderHistory(){
    var box = document.getElementById("histList");
    if (!box) return;
    var capNote = document.getElementById("histCapNote");
    if (capNote) capNote.textContent = (typeof sfIsPremium === "function" && sfIsPremium()) ? t("histCapPremium") : t("histCapFree");
    var a = loadHistory();
    if (!a.length) { box.innerHTML = '<p class="desc">' + esc(t("histEmpty")) + "</p>"; return; }
    var ordered = a.filter(function(x){ return x.fav; }).concat(a.filter(function(x){ return !x.fav; }));
    var html = "";
    ordered.forEach(function(it){
      var idx = a.indexOf(it);
      html += '<div class="histrow">'
        + '<button type="button" class="histfav" data-hfav="' + idx + '" aria-label="Favorite">' + (it.fav ? "★" : "☆") + "</button>"
        + '<div class="hmain" data-hopen="' + idx + '"><div class="hname">' + esc(it.name || "—") + "</div>"
        + '<div class="hmeta">' + esc(it.code || "") + (it.code ? " · " : "") + esc(new Date(it.ts).toLocaleString()) + "</div></div>"
        + (typeof it.nscore === "number" ? '<span class="nschip ' + nutriBandClass(it.nscore) + '">' + it.nscore + "</span>" : "") + "</div>";
    });
    box.innerHTML = html;
    box.querySelectorAll("[data-hfav]").forEach(function(b){
      b.addEventListener("click", function(){
        var arr = loadHistory();
        var i = Number(b.getAttribute("data-hfav"));
        if (!arr[i]) return;
        if (!arr[i].fav && !(typeof sfIsPremium === "function" && sfIsPremium())) {
          var favCount = arr.filter(function(x){ return x.fav; }).length;
          if (favCount >= 5) {
            var note = document.getElementById("favNote");
            if (note) { note.textContent = t("favCap"); note.className = "gateNote show"; }
            return;
          }
        }
        arr[i].fav = !arr[i].fav; saveHistory(arr); renderHistory();
      });
    });
    box.querySelectorAll("[data-hopen]").forEach(function(el){
      el.addEventListener("click", function(){
        var arr = loadHistory();
        var it = arr[Number(el.getAttribute("data-hopen"))];
        if (it && it.code) lookupBarcode(it.code);
      });
    });
  }
  /* ============ ACCOUNTS + TRIAL + TIERS (chunk 2) ============
     Email accounts live server-side (sf: namespace); the device
     holds only a session token. Scanning follows Tom's settled
     model (Dec 2, 2026; changed Dec 4, 2026): the free plan gets
     3 free scans TOTAL (see FREE SCANS + PROMO CODES below); paid
     plans, the trial and promo codes scan without the limit. Paid
     plans also gate: library name search, history beyond 25,
     favorites beyond 5. The Offline pack needs the Premium plan
     ($20/yr). Checkout is a TEST-MODE stub until Stripe is
     connected — no real payment. */
  var SF_TOKEN_KEY = "sfTokenV1", SF_ACCT_KEY = "sfAcctV1", SF_PACK_KEY = "sfOfflinePackV1", SF_ACCT_AT_KEY = "sfAcctAtV1";
  /* L5 (audit, Dec 5, 2026; round 5E) — the round-2..5
     localStorage bearer is RETIRED: the session now lives in
     an httpOnly cookie set by the server (see below), so no
     script on this origin can read a credential. The old
     sfTokenV1 key survives only as the one-time migration
     source. */
  /* Round 5E (L5): there is NO ongoing bearer storage any more.
     The session lives in the server-set __Host-sf_session
     HttpOnly cookie; this page keeps only an in-memory
     authenticated flag (sfAuthed) and the session's CSRF token
     (sfCsrf), both gone on reload until the sfCsrf bootstrap
     re-adopts them from the cookie. A legacy sfTokenV1 value is
     read ONCE here as the migration source for
     sfSessionMigrate and is deleted after a successful
     migration (or cleared when the server calls it invalid). */
  var sfAuthed = false, sfCsrf = "";
  var sfLegacyToken = storeGet(SF_TOKEN_KEY) || "";
  var sfAcct = null;
  try { sfAcct = JSON.parse(storeGet(SF_ACCT_KEY) || "null"); } catch (e) { sfAcct = null; }
  var authMode = "signup", pendingPlan = null, pendingCheckoutKey = null, sfProfPushTimer = 0;
  function sfIsPremium(){ return !!(sfAcct && sfAcct.premium); }
  function sfIsOffline(){ return !!(sfAcct && sfAcct.offline); }
  function sfSetAcct(a){
    sfAcct = a || null;
    if (sfAcct) storeSet(SF_ACCT_KEY, JSON.stringify(sfAcct)); else storeSet(SF_ACCT_KEY, "");
    /* L1 round 5: storing an account view does NOT stamp
       freshness. The cached view is DISPLAY-ONLY until a
       successful server response adopts it (sfMarkAcctVerified
       — called only from a successful sfMe / sign-in response):
       a view written by any other path, or left over from an
       earlier session, vouches for nothing online. Clearing
       the account clears the stamp with it. */
    if (!sfAcct) storeSet(SF_ACCT_AT_KEY, "");
    renderAcct(); renderTiers(); renderPackStatus(); renderHistory();
  }
  /* L1 round 5: freshness is renewed ONLY by a successful
     server response (sfMe / sign-in). A network failure or a
     5xx renews NOTHING — see refreshAccount. */
  function sfMarkAcctVerified(){
    if (sfAcct) storeSet(SF_ACCT_AT_KEY, String(Date.now()));
  }
  /* How long a stored account view stays fresh (15 minutes) —
     used ONLY for online Premium authorization
     (sfOnlinePremium / sfAcctFresh). */
  var SF_ACCT_FRESH_MS = 15 * 60 * 1000;
  function sfAcctFresh(){
    var at = parseInt(storeGet(SF_ACCT_AT_KEY) || "0", 10);
    return !!(at && (Date.now() - at) <= SF_ACCT_FRESH_MS);
  }
  /* Online Premium operations (e.g. the library name search)
     require a FRESH, server-adopted account view — a cached
     Premium snapshot whose last sfMe failed (or never ran)
     authorizes nothing online. */
  function sfOnlinePremium(){ return !!(sfIsPremium() && sfAcctFresh()); }
  /* ============ FREE SCANS (LIFETIME) + PROMO CODES ============
     Tom's settled model (Dec 2, 2026; changed Dec 4, 2026): 3
     free scans TOTAL, then a subscription — the allowance no
     longer refills each day. The AUTHORITATIVE count of
     completed scans lives on the SERVER now (see scanGateLookup
     in lookupBarcode: ?scanlookup=1 counts per visitor hash,
     lifetime, with no daily reset), so clearing this device's
     data does not reset the allowance. The localStorage count
     below remains only as a UI hint — it can show the paywall
     instantly, but the server's answer is the one that decides.
     An active paid/trial plan (the stored account state) or an
     unexpired promo code scans without the limit; both are
     re-validated server-side on every gated lookup. */
  var SCAN_KEY = "sfLifetimeScansV1", LEGACY_SCAN_DAY_KEY = "sfDailyScansV1", PROMO_KEY = "sfPromoV1";
  var FREE_SCANS_TOTAL = 3;
  /* Launch promo codes: one shared code per campaign. The
     grant is PER-REDEEMER and server-side (M3): 12 months from
     the day THIS account/visitor first redeemed it, enforced
     by the scan gate on every lookup — the date stored on this
     device is the server's grant date (adopted at redemption),
     only a display hint, and re-entering the code never
     extends it. A code the server does not know buys nothing.
     Add new campaigns as new rows (here AND in the gate's
     SCAN_GATE_PROMOS); never reuse a retired code. */
  var PROMO_CODES = {
    "FOUNDING100": { months: 12 },  /* 100th-follower prize — X launch, Dec 2026 */
    "SCANFREE1": { months: 6, accountOnly: true },  /* 24-hour signup push, Dec 2026 — Standard free for 6 months. accountOnly: the grant is stamped server-side on the account inside the campaign window, so there is NO signed-out local grant (unlike FOUNDING100's anonymous path). */
    /* The owner's personal code is NOT here on purpose (audit
       H1, Dec 5, 2026): it lives only on the server, honoured
       solely for the owner's own signed-in account. A code
       printed in this file is public by definition. */
  };
  function scansUsed(){
    var s = null;
    try { s = JSON.parse(storeGet(SCAN_KEY) || "null"); } catch (e) { s = null; }
    if (s && typeof s.count === "number" && s.count > 0) return Math.floor(s.count);
    /* Migration (Dec 4, 2026): the free tier changed from 3 scans
       a DAY to 3 scans TOTAL. A device that already counted scans
       under the old daily key seeds its lifetime count from that
       recorded count, so the switch never hands anyone a fresh
       set of 3 on top of scans already used. The old key only
       ever held one day's count, so this can only under-count a
       visitor's true lifetime use, never over-grant — and the
       server gate is the authority either way. */
    var legacy = 0;
    try {
      var o = JSON.parse(storeGet(LEGACY_SCAN_DAY_KEY) || "null");
      if (o && typeof o.count === "number" && o.count > 0) legacy = Math.floor(o.count);
    } catch (e) { legacy = 0; }
    if (legacy > 0) {
      var seed = Math.min(legacy, FREE_SCANS_TOTAL);
      storeSet(SCAN_KEY, JSON.stringify({ count: seed }));
      return seed;
    }
    return 0;
  }
  function noteScanCompleted(){
    storeSet(SCAN_KEY, JSON.stringify({ count: scansUsed() + 1 }));
  }
  /* The stored promo EXACTLY as saved, expired or not. M3
     round 5: a locally expired FOUNDING100 is a SYNC HINT,
     not garbage — the device clock and the server's grant
     clock can disagree, so the code is preserved and sent to
     the gate even past its local expiry (and even at the
     local free-scan cap); only the SERVER may clear it, by
     reporting the grant expired. */
  function promoStoredRaw(){
    var s = null;
    try { s = JSON.parse(storeGet(PROMO_KEY) || "null"); } catch (e) { s = null; }
    if (!s || !s.code || typeof s.expires !== "number") return null;
    return s;
  }
  function promoState(){
    var s = promoStoredRaw();
    if (!s) return null;
    if (Date.now() >= s.expires) return null; /* expired locally: kept as a sync hint (promoStoredRaw), never cleared here */
    return s;
  }
  function hasUnlimitedScans(){
    if (promoState()) return true;
    /* Server-synced FOUNDING100 (fix, Dec 13, 2026): the adopted
       account view carries the account's own grant expiry, so a
       signed-in redeemer is unlimited on any device — not only
       where the local promo record survives. */
    if (sfAcct && (sfAcct.founding100Expires || 0) > Date.now()) return true;
    /* Server-synced SCANFREE1 (Dec 13, 2026): same pattern —
       the account view carries the account's own Standard
       grant expiry (the view also reports plan 'standard'
       while it runs; this is the direct belt-and-braces). */
    if (sfAcct && (sfAcct.scanfree1Expires || 0) > Date.now()) return true;
    return !!(sfAcct && (sfAcct.plan === "standard" || sfAcct.plan === "premium" || sfAcct.plan === "trial"));
  }
  function scanLimitReached(){
    return !hasUnlimitedScans() && scansUsed() >= FREE_SCANS_TOTAL;
  }
  function showPaywall(){
    scanStatus("");
    closeScanPanel();
    showScanMessage('<div class="scanmsg">' + esc(t("limitHit")) + "</div>");
    var w = document.getElementById("subsWrap");
    if (w && w.hidden) { w.hidden = false; document.getElementById("btnSubs").setAttribute("aria-expanded", "true"); }
    var card = document.getElementById("premiumCard");
    if (card) card.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function renderPromo(){
    var st = document.getElementById("promoStatus");
    if (!st) return;
    var s = promoState();
    /* Account-carried grant (fix, Dec 13, 2026): with no local
       record on this device, show the account's own FOUNDING100
       expiry so the promo is visible where it is honoured. */
    if (!s && sfAcct && (sfAcct.founding100Expires || 0) > Date.now()) s = { expires: sfAcct.founding100Expires };
    if (!s && sfAcct && (sfAcct.scanfree1Expires || 0) > Date.now()) s = { expires: sfAcct.scanfree1Expires };
    st.textContent = s ? t("promoActive").replace("{d}", new Date(s.expires).toLocaleDateString()) : "";
  }
  function redeemPromo(){
    var inp = document.getElementById("promoInput");
    var st = document.getElementById("promoStatus");
    var code = String((inp && inp.value) || "").trim().toUpperCase();
    var def = code ? PROMO_CODES[code] : null;
    if (!def) {
      /* One-time gift codes are NOT in the page's static list —
         they exist only as records in the server store. A
         signed-in account asks the server to claim the code
         (sfRedeemCode); signed out there is no account to grant
         to, so the answer is the same as any unknown code. */
      if (code && sfAuthed) { redeemGiftCode(code); return; }
      if (st) st.textContent = t("promoBad");
      return;
    }
    if (def.accountOnly && !sfAuthed) {
      /* Account-only campaign (SCANFREE1): the grant lives on
         the server-side account record inside a fixed window —
         signed out there is no account to stamp, so the answer
         is the same as any unknown code (mirrors gift codes). */
      if (st) st.textContent = t("promoBad");
      return;
    }
    /* M3 (audit, Dec 5, 2026): the grant runs 12 months from
       the FIRST redemption — re-entering the same code must
       never restart this device's clock (it used to reset the
       local expiry on every entry). And signed in, the
       SERVER's per-account grant is the authority: ask it and
       store the date it returns (see redeemGiftCode's static
       branch), never a fresh local one. */
    var existing = promoState();
    if (existing && existing.code === code) {
      if (inp) inp.value = "";
      if (st) st.textContent = t("promoActive").replace("{d}", new Date(existing.expires).toLocaleDateString());
      return;
    }
    if (sfAuthed) { redeemGiftCode(code); return; }
    var exp = new Date(); exp.setMonth(exp.getMonth() + def.months);
    storeSet(PROMO_KEY, JSON.stringify({ code: code, redeemedAt: Date.now(), expires: exp.getTime() }));
    if (inp) inp.value = "";
    if (st) st.textContent = t("promoOk").replace("{d}", exp.toLocaleDateString());
  }
  /* ============ REFER & EARN (Dec 4, 2026) ============
     The owner's Christmas referral program. Attribution: a
     ?ref=<code> landing stores the code on-device (sfRefV1,
     FIRST VISIT WINS — the same pattern as the partner-ref
     build) and submitAuth sends it with a signup; the SERVER
     records referredBy, counts the referral and grants the
     10-friend free year (see sfRecordReferral in the router).
     The account area shows the live counter, the personal link
     with Copy + Share, and the personal QR (same link, for
     in-person "scan my code"). Share-this-score rides the same
     link when signed in; signed out it shares the plain site
     link — no ref, because there is no account to credit. */
  var REF_KEY = "sfRefV1";
  function refAttribution(){
    try { var s = JSON.parse(storeGet(REF_KEY) || "null"); return (s && s.ref) ? String(s.ref) : ""; } catch (e) { return ""; }
  }
  function captureRef(){
    try {
      var q = new URLSearchParams(location.search || "");
      var ref = String(q.get("ref") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
      if (ref && !refAttribution()) storeSet(REF_KEY, JSON.stringify({ ref: ref, via: String(location.pathname || ""), at: Date.now() }));
    } catch (e) {}
  }
  var sfRefState = null;
  function copyTextToClipboard(text, btn){
    function done(){ if (btn) { var old = btn.textContent; btn.textContent = "✅ " + t("copied"); setTimeout(function(){ btn.textContent = old; }, 1800); } }
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function(){});
    }
  }
  function shareTextOrCopy(text, btn){
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share({ title: "Scan This Item", text: text }).catch(function(){});
      return;
    }
    copyTextToClipboard(text, btn);
  }
  function renderReferral(){
    var host = document.getElementById("refBlock");
    if (!host) return;
    if (!sfAuthed) { host.innerHTML = ""; sfRefState = null; return; }
    sfPost({ action: "sfReferral" }).then(function(d){
      if (!d || !d.ok || !d.referral) { host.innerHTML = ""; return; }
      sfRefState = d.referral;
      var r = d.referral;
      var countLine;
      if (r.granted) countLine = esc(t("refDone")) + "<br>" + esc(t("refUntil").replace("{d}", new Date(r.grantExpires).toLocaleDateString()));
      else if (r.remaining === 1) countLine = esc(t("refOne").replace("{x}", String(r.count)));
      else countLine = esc(t("refCount").replace("{x}", String(r.count)).replace("{n}", String(r.remaining)));
      host.innerHTML = '<div style="margin-top:12px;border-top:1px solid rgba(127,127,127,.35);padding-top:10px">' +
        '<p class="acctline"><b>🎁 ' + esc(t("refTitle")) + '</b><br>' + countLine + '</p>' +
        '<p class="acctline">' + esc(t("refYourLink")) + ': <span style="word-break:break-all">' + esc(r.link) + '</span></p>' +
        '<div class="acctbtns"><button type="button" id="refCopy">' + esc(t("refCopyLink")) + '</button>' +
        '<button type="button" class="plain" id="refShare">' + esc(t("refShareInvite")) + '</button></div>' +
        '<p class="acctline">' + esc(t("refQrNote")) + '</p>' +
        '<canvas id="refQr" width="196" height="196" style="width:196px;height:196px;image-rendering:pixelated;background:#fff"></canvas>' +
        '</div>';
      document.getElementById("refCopy").addEventListener("click", function(){ copyTextToClipboard(r.link, this); });
      document.getElementById("refShare").addEventListener("click", function(){ shareTextOrCopy(t("refInviteText").replace("{link}", r.link), this); });
      drawQr(document.getElementById("refQr"), r.link);
    }).catch(function(){ /* additive block: the account area stands without it */ });
  }
  function shareScore(){
    if (!lastFood) return;
    var name = lastFood.foodName || "";
    var score = (lastFood.r && lastFood.r.nutriscore && typeof lastFood.r.nutriscore.score100 === "number") ? lastFood.r.nutriscore.score100 : null;
    var link = sfRefState && sfRefState.link ? sfRefState.link : "https://scanthisitem.com";
    var text = (score !== null)
      ? t("refScoreText").replace("{name}", name).replace("{score}", String(score)).replace("{link}", link)
      : (name ? name + " — Scan This Item " + link : "Scan This Item " + link);
    shareTextOrCopy(text, document.getElementById("btnShareScore"));
  }
  /* ---- minimal QR encoder: byte mode, EC level L, versions
     1-5 (all single-block at L, so no interleaving), fixed
     mask 0. Sized for the ~38-char referral link (lands on
     version 3). Reed-Solomon over GF(256) with primitive
     0x11d; format info written for (L, mask 0). Verified
     against a real decoder in referral-tests.mjs. ---- */
  var QR_DATA_CW_L = [19, 34, 55, 80, 108], QR_EC_CW_L = [7, 10, 15, 20, 26], QR_ALIGN_L = [0, 18, 22, 26, 30], QR_REM_L = [0, 7, 7, 7, 7];
  var GF_EXP = [], GF_LOG = [];
  (function(){ var x = 1; for (var i = 0; i < 255; i++){ GF_EXP[i] = x; GF_LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; } for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255]; })();
  function gfMul(a, b){ return (a && b) ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0; }
  function qrGenPoly(deg){
    var poly = [1];
    for (var i = 0; i < deg; i++){
      var next = [], a = GF_EXP[i], j;
      for (j = 0; j <= poly.length; j++) next.push(0);
      for (j = 0; j < poly.length; j++){ next[j] ^= poly[j]; next[j + 1] ^= gfMul(poly[j], a); }
      poly = next;
    }
    return poly;
  }
  function qrEc(data, gen){
    var deg = gen.length - 1, res = [], i, j;
    for (i = 0; i < deg; i++) res.push(0);
    for (i = 0; i < data.length; i++){
      var factor = data[i] ^ res.shift(); res.push(0);
      if (factor) for (j = 0; j < deg; j++) res[j] ^= gfMul(gen[j + 1], factor);
    }
    return res;
  }
  function qrMatrix(text){
    var bytes = [], i, j;
    for (i = 0; i < text.length; i++) bytes.push(text.charCodeAt(i) & 0xff);
    var ver = -1;
    for (i = 0; i < 5; i++){ if (bytes.length <= Math.floor((QR_DATA_CW_L[i] * 8 - 12) / 8)) { ver = i; break; } }
    if (ver < 0) return null;
    var dataCw = QR_DATA_CW_L[ver], ecCw = QR_EC_CW_L[ver];
    var bits = [];
    function put(val, len){ for (var k = len - 1; k >= 0; k--) bits.push((val >>> k) & 1); }
    put(4, 4); put(bytes.length, 8);
    bytes.forEach(function(b){ put(b, 8); });
    var cap = dataCw * 8, term = Math.min(4, cap - bits.length);
    for (i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    var data = [];
    for (i = 0; i < bits.length; i += 8){ var v = 0; for (j = 0; j < 8; j++) v = (v << 1) | bits[i + j]; data.push(v); }
    var pads = [0xec, 0x11], pi = 0;
    while (data.length < dataCw) data.push(pads[pi++ % 2]);
    var stream = [];
    data.concat(qrEc(data, qrGenPoly(ecCw))).forEach(function(b){ for (var k = 7; k >= 0; k--) stream.push((b >>> k) & 1); });
    for (i = 0; i < QR_REM_L[ver]; i++) stream.push(0);
    var size = 21 + 4 * ver, m = [], fn = [];
    for (i = 0; i < size; i++){ m.push([]); fn.push([]); for (j = 0; j < size; j++){ m[i].push(0); fn[i].push(false); } }
    function setF(r, c, v){ m[r][c] = v; fn[r][c] = true; }
    function finder(r0, c0){
      for (var r = -1; r < 8; r++) for (var c = -1; c < 8; c++){
        var rr = r0 + r, cc = c0 + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        var dark = (r >= 0 && r <= 6 && (c === 0 || c === 6)) || (c >= 0 && c <= 6 && (r === 0 || r === 6)) || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
        setF(rr, cc, dark ? 1 : 0);
      }
    }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    for (i = 8; i < size - 8; i++){ setF(6, i, i % 2 === 0 ? 1 : 0); setF(i, 6, i % 2 === 0 ? 1 : 0); }
    var ac = QR_ALIGN_L[ver];
    if (ac){
      for (var ar = -2; ar <= 2; ar++) for (var acx = -2; acx <= 2; acx++)
        setF(ac + ar, ac + acx, Math.max(Math.abs(ar), Math.abs(acx)) === 1 ? 0 : 1);
    }
    for (i = 0; i < 9; i++){ if (!fn[8][i]) setF(8, i, 0); if (!fn[i][8]) setF(i, 8, 0); }
    for (i = 0; i < 8; i++){ if (!fn[8][size - 1 - i]) setF(8, size - 1 - i, 0); if (!fn[size - 1 - i][8]) setF(size - 1 - i, 8, 0); }
    setF(size - 8, 8, 1); /* dark module */
    var pos = 0;
    for (var right = size - 1; right > 0; right -= 2){
      if (right === 6) right = 5;
      var upward = ((right + 1) & 2) === 0;
      for (var vert = 0; vert < size; vert++){
        var row = upward ? size - 1 - vert : vert;
        for (j = 0; j < 2; j++){
          var col = right - j;
          if (!fn[row][col]){
            var bit = pos < stream.length ? stream[pos] : 0;
            if ((row + col) % 2 === 0) bit ^= 1; /* mask 0 */
            m[row][col] = bit;
            pos++;
          }
        }
      }
    }
    var FMT = "111011111000100"; /* EC level L, mask 0 */
    var fp = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    for (i = 0; i < 15; i++) m[fp[i][0]][fp[i][1]] = FMT.charAt(i) === "1" ? 1 : 0;
    for (i = 0; i < 7; i++) m[size - 1 - i][8] = FMT.charAt(i) === "1" ? 1 : 0;
    for (i = 0; i < 8; i++) m[8][size - 8 + i] = FMT.charAt(7 + i) === "1" ? 1 : 0;
    return m;
  }
  function drawQr(cv, text){
    if (!cv || !cv.getContext) return;
    var m = qrMatrix(text);
    if (!m) return;
    var size = m.length, quiet = 4, total = size + quiet * 2;
    var scale = Math.max(1, Math.floor(cv.width / total));
    var off = Math.floor((cv.width - scale * total) / 2);
    var cx = cv.getContext("2d");
    cx.fillStyle = "#ffffff"; cx.fillRect(0, 0, cv.width, cv.height);
    cx.fillStyle = "#000000";
    for (var r = 0; r < size; r++) for (var c = 0; c < size; c++)
      if (m[r][c]) cx.fillRect(off + (c + quiet) * scale, off + (r + quiet) * scale, scale, scale);
  }
  /* One-time gift code redemption (Dec 4, 2026): the server
     claims the code atomically for this account and stamps
     Premium on it; the account view returned in the answer is
     adopted wholesale, exactly like the Stripe verify flow. */
  function redeemGiftCode(code){
    var inp = document.getElementById("promoInput");
    var st = document.getElementById("promoStatus");
    sfPost({ action: "sfRedeemCode", code: code }).then(function(d){
      if (d && d.ok && d.gift) {
        sfSetAcct(d.account);
        if (inp) inp.value = "";
        if (st) st.textContent = t("promoOk").replace("{d}", new Date(d.planExpires).toLocaleDateString());
        var bar = document.getElementById("acctBar");
        if (bar) bar.scrollIntoView({ block: "nearest", behavior: "smooth" });
      } else if (d && d.ok && d.static) {
        /* Static campaign code, answered by the server: adopt
           the server's per-account grant expiry verbatim (M3) —
           the local fallback (own months from today) applies
           only if an older server omits it. An existing local
           grant for the same code keeps its EARLIER date. */
        var expMs = (typeof d.grantExpires === "number" && d.grantExpires > 0) ? d.grantExpires : 0;
        if (!expMs) { var e2 = new Date(); e2.setMonth(e2.getMonth() + (d.months || 12)); expMs = e2.getTime(); }
        var prev = promoState();
        if (prev && prev.code === code && prev.expires < expMs) expMs = prev.expires;
        storeSet(PROMO_KEY, JSON.stringify({ code: code, redeemedAt: Date.now(), expires: expMs }));
        if (inp) inp.value = "";
        if (st) st.textContent = t("promoOk").replace("{d}", new Date(expMs).toLocaleDateString());
      } else if (d && d.promoExpired) {
        /* The server says this account's grant has run its 12
           months — drop any stale local copy and say so. */
        try { storeSet(PROMO_KEY, ""); } catch (e) {}
        if (st) st.textContent = t("promoBad");
      } else if (d && d.giftUsed) {
        if (st) st.textContent = t("promoUsed");
      } else {
        if (st) st.textContent = t("promoBad");
      }
    }).catch(function(){ if (st) st.textContent = t("promoBad"); });
  }
  function sfPlanLabel(){
    if (!sfAcct) return t("planFree");
    if (sfAcct.plan === "standard") return t("planStandard");
    if (sfAcct.plan === "premium") return t("planPremium");
    if (sfAcct.plan === "trial") return t("planTrial");
    return t("planFree");
  }
  function renderAcct(){
    var host = document.getElementById("acctState");
    if (!host) return;
    if (!sfAuthed || !sfAcct) {
      host.innerHTML = '<p class="acctline">' + esc(t("acctFreeNote")) + '</p>' +
        '<div class="acctbtns"><button type="button" id="acctCreate">' + esc(t("createAcct")) + '</button>' +
        '<button type="button" class="plain" id="acctSignin">' + esc(t("signInBtn")) + '</button></div>';
      document.getElementById("acctCreate").addEventListener("click", function(){ openAuth("signup"); });
      document.getElementById("acctSignin").addEventListener("click", function(){ openAuth("signin"); });
      return;
    }
    var line2 = "";
    if (sfAcct.plan === "trial") {
      var days = Math.max(0, Math.ceil((sfAcct.trialEnds - Date.now()) / 86400000));
      line2 = t("trialLeft").replace("{d}", String(days));
    } else if (sfAcct.planExpires) {
      line2 = t("planUntil").replace("{d}", new Date(sfAcct.planExpires).toLocaleDateString());
    }
    host.innerHTML = '<p class="acctline"><b>' + esc(sfAcct.email) + '</b> · <span class="pill' + (sfAcct.plan === "free" ? " free" : "") + '">' + esc(sfPlanLabel()) + '</span>' +
      (sfAcct.testMode ? ' <span class="pill test">TEST</span>' : '') + (line2 ? '<br>' + esc(line2) : '') + '</p>' +
      '<p class="acctline">' + esc(t("supportLine")).replace("scanthisitem@gmail.com", '<a href="mailto:scanthisitem@gmail.com">scanthisitem@gmail.com</a>') + '</p>' +
      '<div class="acctbtns">' +
      (sfAcct.plan !== "premium" ? '<button type="button" id="acctUpgrade">' + esc(t("upgradeBtn")) + '</button>' : '') +
      '<button type="button" class="plain" id="acctSignout">' + esc(t("signOutBtn")) + '</button></div>' +
      '<div id="refBlock"></div>';
    var up = document.getElementById("acctUpgrade");
    if (up) up.addEventListener("click", function(){ document.getElementById("premiumCard").scrollIntoView({ block: "nearest", behavior: "smooth" }); });
    document.getElementById("acctSignout").addEventListener("click", function(){
      /* Round 5E (L5): sign out with the cookie + CSRF — the
         request carries NO bearer; the server revokes the
         session and its CSRF state and expires the cookie.
         Local state (flag, CSRF, account, any legacy token
         remnant) clears immediately, before the request. */
      var wasAuthed = sfAuthed;
      var csrf = sfCsrf;
      sfAuthed = false; sfCsrf = ""; sfLegacyToken = "";
      storeSet(SF_TOKEN_KEY, "");
      sfSetAcct(null);
      document.getElementById("authCard").hidden = true;
      document.getElementById("checkoutPanel").hidden = true;
      if (wasAuthed) {
        /* L5 (round 4) + L1 round 5: the revocation rides a
           keepalive fetch, and sendBeacon is the fallback for
           EVERY failure shape — synchronous throw, fetch
           unavailable, an ASYNCHRONOUS rejection, and a
           resolved-but-non-success response alike. Round 4
           fell back only on a synchronous failure, so a
           rejected or 5xx keepalive silently lost the
           revocation and the "signed out" token stayed valid
           server-side for its full TTL. Local state was
           already cleared above, immediately, before any of
           this — the server deletion is idempotent, so a
           duplicate delivery (fetch + beacon) is harmless. */
        var sbody = JSON.stringify({ action: "sfSignout" });
        var beaconFallback = function(){
          try {
            if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
              navigator.sendBeacon("/api/luna-games?sf=1", new Blob([sbody], { type: "application/json" }));
            }
          } catch (e) {}
        };
        var fetchPromise = null;
        try {
          if (typeof fetch === "function") {
            fetchPromise = fetch("/api/luna-games?sf=1", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-SF-CSRF": csrf }, body: sbody, keepalive: true });
          }
        } catch (e) { fetchPromise = null; }
        if (fetchPromise && typeof fetchPromise.then === "function") {
          fetchPromise.then(function(resp){
            if (!resp || resp.ok === false) beaconFallback();
          }, function(){ beaconFallback(); });
        } else {
          beaconFallback();
        }
      }
    });
    suppressStalePayStatus();
    renderReferral();
  }
  function renderTiers(){
    var stdBtn6 = document.getElementById("btnGetStandard6"), stdBtn12 = document.getElementById("btnGetStandard12"), prmBtn = document.getElementById("btnGetPremium");
    if (!stdBtn6 || !stdBtn12 || !prmBtn) return;
    var tb = document.getElementById("testBanner");
    if (tb) tb.hidden = (CHECKOUT.mode === "live");
    var plan = sfAcct ? sfAcct.plan : "free";
    document.getElementById("tierStandard").className = "tiercard" + (plan === "standard" ? " current" : "");
    document.getElementById("tierPremium").className = "tiercard" + (plan === "premium" ? " current" : "");
    /* Live mode: a buy button whose Payment Link has not been
       pasted into CHECKOUT yet is hidden outright — never a dead
       button, and never a fall-back to some other link. */
    stdBtn6.hidden = (CHECKOUT.mode === "live" && !CHECKOUT.standard6);
    stdBtn12.hidden = (CHECKOUT.mode === "live" && !CHECKOUT.standard12);
    prmBtn.hidden = (CHECKOUT.mode === "live" && !CHECKOUT.premium);
    if (plan === "standard") {
      stdBtn6.disabled = true; stdBtn6.textContent = t("currentPlanBtn");
      stdBtn12.disabled = true; stdBtn12.hidden = true;
      prmBtn.disabled = false; prmBtn.textContent = t("upgradePremium");
    } else if (plan === "premium") {
      prmBtn.disabled = true; prmBtn.textContent = t("currentPlanBtn");
      stdBtn6.disabled = true; stdBtn6.textContent = t("offF1");
      stdBtn12.disabled = true; stdBtn12.hidden = true;
    } else {
      stdBtn6.disabled = false; stdBtn6.textContent = t("getStandard6");
      stdBtn12.disabled = false; stdBtn12.textContent = t("getStandard12");
      prmBtn.disabled = false; prmBtn.textContent = t("getPremium");
    }
  }
  function openAuth(mode){
    authMode = mode === "signin" ? "signin" : "signup";
    var card = document.getElementById("authCard");
    card.hidden = false;
    /* The account-first checkout note belongs only to a pending
       buy tap; any other open of this panel keeps it hidden. */
    if (!pendingCheckoutKey) { var nn = document.getElementById("authNote"); if (nn) nn.hidden = true; }
    document.getElementById("authTitle").textContent = t(authMode === "signin" ? "authSigninTitle" : "authCreateTitle");
    document.getElementById("btnAuthGo").textContent = t(authMode === "signin" ? "authGoSignin" : "authGoCreate");
    document.getElementById("authToggle").textContent = t(authMode === "signin" ? "authToCreate" : "authToSignin");
    /* Password reset (Dec 7, 2026): the "Forgot password?"
       entry point lives under Sign in only; the request box
       starts hidden on every open. */
    var fw = document.getElementById("authForgotWrap"); if (fw) fw.hidden = authMode !== "signin";
    var rb = document.getElementById("resetBox"); if (rb) rb.hidden = true;
    document.getElementById("authErr").className = "autherr";
    /* L4 round 6: mount (once) + sync the challenge widget for
       signup; sign-in renders it inert and never gates on it. */
    if (authMode === "signup") sfChallengeMount(); else sfChallengeSync();
    card.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function authError(msg){
    var e = document.getElementById("authErr");
    e.textContent = msg || "";
    e.className = "autherr" + (msg ? " show" : "");
  }
  /* L4 round 6 (Marcus spec): the anti-automation challenge
     lifecycle, implemented against the provider's real client
     contract. Provider: Cloudflare Turnstile — index.html
     loads its SDK and this code renders the widget EXPLICITLY
     into #sfChallengeMount (signup mode only). The site key is
     deployment-provided via SF_CHALLENGE_SITEKEY below (empty
     in source = not configured; the secret never ships in
     client code, and the server verifies every token through
     its own adapter — SF_CHALLENGE_VERIFY_URL — and fails
     closed). Lifecycle: the widget callback stores ONE fresh
     token and enables the signup button; the token is
     submitted exactly once (sfChallengeToken consumes it) and
     cleared after every submission; expiry, error or a server
     refusal resets the widget, so signup stays disabled until
     a NEW fresh token arrives. Sign-in NEVER touches the
     challenge. Where the widget is not configured, the
     deployment/test seam window.__SF_CHALLENGE_TOKEN remains
     the token source (the harness and the SF_CHALLENGE_FAKE
     server mode use it) — server verification is unchanged. */
  var SF_CHALLENGE_SITEKEY = ""; /* deployment-provided Turnstile site key */
  var sfChallengeFresh = "";
  var sfChallengeWidgetId = null;
  function sfChallengeSitekey(){
    /* The deployment seam: a page-level override wins over the
       source constant (also how the test harness configures a
       key without editing source). */
    try { return String(window.__SF_CHALLENGE_SITEKEY || SF_CHALLENGE_SITEKEY || ""); } catch (e) { return SF_CHALLENGE_SITEKEY; }
  }
  function sfChallengeConfigured(){
    try { return !!(sfChallengeSitekey() && window.turnstile && document.getElementById("sfChallengeMount")); }
    catch (e) { return false; }
  }
  function sfChallengeSync(){
    var btn = document.getElementById("btnAuthGo");
    if (!btn) return;
    /* Signup is disabled until a fresh token exists ONLY when
       a widget is actually configured; sign-in is never gated. */
    btn.disabled = (authMode === "signup" && sfChallengeConfigured() && !sfChallengeFresh);
  }
  function sfChallengeMount(){
    if (!sfChallengeConfigured() || sfChallengeWidgetId !== null) { sfChallengeSync(); return; }
    try {
      sfChallengeWidgetId = window.turnstile.render("#sfChallengeMount", {
        sitekey: sfChallengeSitekey(),
        callback: function(tok){ sfChallengeFresh = String(tok || ""); sfChallengeSync(); },
        "expired-callback": function(){ sfChallengeFresh = ""; sfChallengeSync(); },
        "error-callback": function(){ sfChallengeFresh = ""; sfChallengeSync(); }
      });
    } catch (e) { sfChallengeWidgetId = null; }
    sfChallengeSync();
  }
  function sfChallengeReset(){
    sfChallengeFresh = "";
    if (sfChallengeWidgetId !== null) {
      try { window.turnstile.reset(sfChallengeWidgetId); } catch (e) { /* widget gone: state already cleared */ }
    }
    sfChallengeSync();
  }
  function sfChallengeToken(){
    if (sfChallengeFresh) { var tok = sfChallengeFresh; sfChallengeFresh = ""; return tok; } /* single-use: consumed here */
    try { return String(window.__SF_CHALLENGE_TOKEN || ""); } catch (e) { return ""; }
  }
  var sfPendingEmail = "";
  function showVerifyBox(email, deliveryFailed){
    sfPendingEmail = email || sfPendingEmail;
    var box = document.getElementById("verifyBox");
    if (box) box.hidden = false;
    var note = document.getElementById("verifyNote");
    if (note && sfPendingEmail) {
      /* L4 round 6: a failed delivery is shown as exactly that —
         never as "we emailed you". The account exists and stays
         unverified; Resend (below the box) stays available. */
      note.textContent = deliveryFailed
        ? "Your account is saved, but the confirmation email to " + sfPendingEmail + " could not be sent just now. Use \u201CResend the code\u201D below to try again — your 7-day trial starts when you confirm."
        : "We emailed a confirmation code to " + sfPendingEmail + ". Enter it to activate your account — your 7-day trial starts when you confirm.";
    }
  }
  function adoptSession(d){
    /* Round 5E (L5): a confirmed auth response carries the
       CSRF token and the account view — never a bearer. The
       session itself is the server-set HttpOnly cookie. */
    sfAuthed = true;
    sfCsrf = (d && d.csrf) || "";
    document.getElementById("authCard").hidden = true;
    var vb = document.getElementById("verifyBox"); if (vb) vb.hidden = true;
    sfSetAcct(d.account);
    sfMarkAcctVerified(); /* L1 round 5: a successful auth response adopts server state */
    var goKey = pendingCheckoutKey; pendingCheckoutKey = null;
    var noteEl = document.getElementById("authNote"); if (noteEl) noteEl.hidden = true;
    tryStripeVerify();
    refreshAccount();
    /* Stripe binding fix A (Dec 13, 2026): the continuation goes
       through openCheckout so the post-signup purchase also gets
       an identity-stamped server session (with the same Payment
       Link fallback), not a bare anonymous link. */
    if (goKey && CHECKOUT.mode === "live" && CHECKOUT[goKey]) { openCheckout(goKey); }
  }
  function submitAuth(){
    var email = document.getElementById("authEmail").value, pw = document.getElementById("authPass").value;
    authError("");
    var payload = { action: authMode === "signin" ? "sfSignin" : "sfSignup", email: email, password: pw };
    /* Refer & Earn: a stored ?ref= attribution (first visit wins)
       rides along with a SIGNUP only — the server records
       referredBy on the new account and counts it for the code's
       owner. Sign-ins never carry it. */
    if (authMode === "signup") {
      var rf = refAttribution(); if (rf) payload.ref = rf;
      payload.challengeToken = sfChallengeToken();
    }
    sfPost(payload).then(function(d){
      /* L4 round 6: whatever the answer, the challenge token is
         spent — clear it and reset the widget so the next
         attempt needs a fresh one. Sign-in never had one. */
      if (authMode === "signup") sfChallengeReset();
      if (!d || !d.ok) {
        /* Round 5E (L4): an unverified sign-in is refused with
           the pending flag — surface the confirmation flow
           instead of a dead end. */
        if (d && d.pendingVerification) { showVerifyBox(email); }
        authError((d && d.error) || "—"); return;
      }
      if (d.pendingVerification) {
        /* Round 5E (L4): signup creates a PENDING account — no
           session exists until the emailed code is confirmed.
           Show the confirmation flow; adopt nothing yet.
           L4 round 6: deliveryFailed is surfaced honestly in
           the verify box (the email did NOT go out). */
        showVerifyBox(email, !!d.deliveryFailed);
        authError("");
        return;
      }
      adoptSession(d);
    }).catch(function(){ if (authMode === "signup") sfChallengeReset(); authError("—"); });
  }
  /* Password reset request (Marcus Pass 1 spec, Dec 7, 2026):
     the server's answer NEVER says whether the account exists
     — the copy here is the spec's neutral wording in every
     locale. When the server reports mailConfigured:false (no
     mail provider wired), the honest manual-reset notice
     renders instead of any "sent" claim. Server failures are
     mapped from the stable errorCode through t(...) — raw
     server error strings are never rendered (spec item 12). */
  function sfErrorText(d){
    var code = (d && d.errorCode) || "";
    if (code === "INVALID_EMAIL") return t("errInvalidEmail");
    if (code === "RATE_LIMITED") return t("errRateLimited");
    if (code === "ORIGIN_DENIED") return t("errOrigin");
    if (code === "RESET_TOKEN_INVALID") return t("resetInvalid");
    if (code === "PASSWORD_POLICY") return t("pwHint");
    return t("errServer");
  }
  function submitResetRequest(){
    var email = document.getElementById("authEmail").value;
    authError("");
    /* Pass 2 items 12.3 + 6 (UX polish): the chosen language
       rides with the request so the emailed link lands on the
       reset page in the same language, and the button is
       disabled while the request is in flight so a double-tap
       cannot race the server's timing floor. */
    var btn = document.getElementById("btnResetGo");
    if (btn) btn.disabled = true;
    sfPost({ action: "sfResetRequest", email: email, lang: LANG }).then(function(d){
      if (btn) btn.disabled = false;
      if (!d || !d.ok) { authError(sfErrorText(d)); return; }
      if (d.mailConfigured === false) { authError(t("resetManual")); return; }
      authError(t("resetSent"));
    }).catch(function(){ if (btn) btn.disabled = false; authError(t("errServer")); });
  }
  function submitVerify(){
    var codeEl = document.getElementById("verifyCode");
    var code = codeEl ? String(codeEl.value || "").trim() : "";
    var email = sfPendingEmail || document.getElementById("authEmail").value;
    authError("");
    sfPost({ action: "sfVerifyEmail", email: email, token: code }).then(function(d){
      if (!d || !d.ok) { authError((d && d.error) || "—"); return; }
      adoptSession(d);
    }).catch(function(){ authError("—"); });
  }
  function resendVerify(){
    var email = sfPendingEmail || document.getElementById("authEmail").value;
    sfPost({ action: "sfResendVerification", email: email }).then(function(d){
      if (d && !d.ok) {
        authError((d && d.error) || "—");
        /* L4 round 6: a delivery failure keeps the resend route
           visibly available and says the email did not go out. */
        if (d && d.deliveryFailed) {
          var n2 = document.getElementById("verifyNote");
          if (n2) n2.textContent = "The confirmation email could not be sent just now. Your account is saved — try Resend again in a moment.";
        }
        return;
      }
      var note = document.getElementById("verifyNote");
      if (note) note.textContent = "A new confirmation code is on its way to " + email + ". The previous code no longer works.";
    }).catch(function(){});
  }
  function refreshAccount(){
    if (!sfAuthed) { renderAcct(); renderTiers(); renderPackStatus(); return; }
    sfPost({ action: "sfMe" }).then(function(d){
      if (d && d.ok) { sfSetAcct(d.account); sfMarkAcctVerified(); return; }
      /* L1 (round 4 + round 5): only an explicit "not signed
         in" answer clears the local session — and with it the
         cached pack's account binding, so cached-pack access
         is disabled. Round 3 cleared it on ANY not-ok answer —
         including a transient 500 from the server — which
         logged the user out locally over a hiccup. A network
         failure or 5xx keeps the last known account view for
         DISPLAY, but renews NOTHING: freshness is not stamped
         here, so the stale view authorizes no online Premium
         operation (sfOnlinePremium) — only a successful sfMe
         renews it. */
      if (d && d.error === "not signed in") { sfAuthed = false; sfCsrf = ""; sfLegacyToken = ""; storeSet(SF_TOKEN_KEY, ""); sfSetAcct(null); }
    }).catch(function(){ /* offline / 5xx: keep the display view; freshness NOT renewed */ });
  }
  /* Round 5E (L5): session bootstrap on (re)load.
     - A legacy sfTokenV1 bearer is migrated ONCE through
       sfSessionMigrate: the server rotates it to a cookie
       session, and the local copy is deleted ONLY after that
       success. An invalid legacy token is cleared and the page
       requires a fresh sign-in; a network failure keeps it for
       the next load's retry (it is never USED as a credential).
     - With no legacy token, the sfCsrf bootstrap re-adopts the
       cookie session (CSRF + account) after a reload. A
       DEFINITIVE not-signed-in answer fully clears the local
       session, cached account and stored pack (L1 round 6);
       a network failure clears nothing. */
  function sfBootstrapSession(){
    if (sfLegacyToken) {
      var legacy = sfLegacyToken;
      sfPost({ action: "sfSessionMigrate", token: legacy }).then(function(d){
        if (d && d.ok) {
          sfLegacyToken = "";
          storeSet(SF_TOKEN_KEY, "");
          sfAuthed = true;
          sfCsrf = d.csrf || "";
          if (d.account) { sfSetAcct(d.account); sfMarkAcctVerified(); }
          refreshAccount();
          /* Stripe binding fix C (Dec 13, 2026): init runs
             handleStripeReturn() before this bootstrap resolves,
             so its verify attempt saw a signed-out page and
             bailed. Now that the session is adopted, run the
             verify again — a stashed Stripe return on an
             already-signed-in device finally reaches the server. */
          tryStripeVerify();
          return;
        }
        /* The server rejected the legacy token: clear it and
           require sign-in. */
        sfLegacyToken = "";
        storeSet(SF_TOKEN_KEY, "");
        sfAuthed = false; sfCsrf = "";
        sfSetAcct(null);
      }).catch(function(){ /* offline: keep the legacy token for the next load; it authorizes nothing */ });
      return;
    }
    sfPost({ action: "sfCsrf" }).then(function(d){
      if (d && d.ok && d.account) {
        sfAuthed = true;
        sfCsrf = d.csrf || "";
        sfSetAcct(d.account);
        sfMarkAcctVerified();
        refreshAccount();
        /* Stripe binding fix C (Dec 13, 2026): same re-verify
           as the migration path above — the return handler ran
           before this cookie session was restored. */
        tryStripeVerify();
      } else if (d && d.error === "not signed in") {
        /* L1 round 6 (Marcus spec): a DEFINITIVE no-session
           answer at bootstrap revokes the local session
           completely — cached account, freshness and the
           stored offline pack all go, so a revoked device
           cannot keep serving paid lookups from cache. Only
           this explicit answer does it: the .catch below
           (offline / network failure / 5xx) changes NOTHING,
           so a transient connectivity loss never masquerades
           as a sign-out and the signed offline lease keeps
           working where it is still valid. */
        sfAuthed = false;
        sfCsrf = "";
        sfLegacyToken = "";
        storeSet(SF_TOKEN_KEY, "");
        sfSetAcct(null);
        sfPackPurge();
        renderPackStatus();
      }
    }).catch(function(){ /* no definitive answer: signed-out/lease state stands, nothing is cleared */ });
  }
  /* ---------- checkout ----------
     ONE config point for plan checkout. mode "test" runs the
     TEST-MODE stub below (Stripe's public test card — nothing is
     charged, the plan activates instantly on this device). In
     "live" mode the plan buttons send a SIGNED-IN buyer to a
     server-created, identity-stamped Checkout Session
     (sfCreateCheckout), falling back to the Stripe Payment Link
     pasted here on any failure (account-first: a
     signed-out tap opens create-account first and continues to
     checkout right after sign-up — see openCheckout) and the
     TEST MODE banner hides itself. THREE links (Tom's prices, Dec 4, 2026):
     Standard $6/6 months, Standard $10/year, Premium $20/year.
     A link left EMPTY hides its buy button (renderTiers) — the
     button never falls back to another link. After payment,
     Stripe redirects back to ?paid=1&session_id=... and the
     return handler below links the payment to the account
     (server-side sfStripeVerify does the real checking). */
  var CHECKOUT = {
    mode: "live",
    standard6: "https://buy.stripe.com/bJeaEZ64ocQIaUK1kednW02",
    standard12: "https://buy.stripe.com/8x24gBcsM6skfb05AudnW03",
    premium: "https://buy.stripe.com/00weVf50k4kc8MCgf8dnW01"
  };
  function openCheckout(key){
    if (CHECKOUT.mode === "live") {
      if (!sfAuthed) {
        /* Account-first (owner directive, Dec 4, 2026): a paid plan
           can only land on an account — a signed-out buyer who pays
           at Stripe and navigates back by hand loses the unlock.
           So a signed-out buy tap opens create-account first, with
           the acctFirstNote showing, and remembers the plan;
           submitAuth continues straight to this plan's Stripe link
           the moment the account exists. */
        pendingCheckoutKey = key;
        openAuth("signup");
        var n = document.getElementById("authNote");
        if (n) n.hidden = false;
        return;
      }
      /* Stripe binding fix A (Dec 13, 2026): a signed-in buyer
         first asks the server for a Checkout Session stamped
         with their account identity (sfCreateCheckout), so the
         payment can be bound to this account even if the return
         trip breaks. ANY failure — or a reply without a URL —
         falls back to the Payment Link below, so this can never
         sell worse than the link alone did. */
      sfPost({ action: "sfCreateCheckout", checkoutKey: key }).then(function(d){
        if (d && d.ok && d.url) { window.location.href = d.url; return; }
        if (CHECKOUT[key]) { window.location.href = CHECKOUT[key]; }
      }).catch(function(){
        if (CHECKOUT[key]) { window.location.href = CHECKOUT[key]; }
      });
      return;
    }
    var plan = (key === "premium") ? "premium" : "standard";
    if (!sfAuthed) { openAuth("signup"); return; }
    sfPost({ action: "sfCheckout", plan: plan }).then(function(d){
      if (!d || !d.ok) return;
      pendingPlan = plan;
      document.getElementById("checkoutTitle").textContent = d.action === "upgrade" ? t("upgradeBtn") : t("premiumTitle");
      document.getElementById("checkoutDesc").textContent =
        d.action === "upgrade" ? t("checkoutUpg") : (plan === "premium" ? t("checkoutPrm") : t("checkoutStd"));
      document.getElementById("btnPayTest").textContent = t("payTestBtn") + " · $" + d.price;
      var p = document.getElementById("checkoutPanel");
      p.hidden = false;
      p.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }).catch(function(){});
  }
  /* ---------- Stripe return: link the payment to the account -----
     Stripe sends the buyer back to
     ?paid=1&session_id={CHECKOUT_SESSION_ID}. The session id is
     stashed on the device, the URL is cleaned, and the id is sent
     to sfStripeVerify with the account session token — the SERVER
     re-reads the session from Stripe and grants the plan; this
     page never decides anything about money. If the buyer is not
     signed in yet, the sign-in opens first and the verify runs
     right after a successful sign-in (submitAuth calls
     tryStripeVerify). Verification is idempotent server-side, so
     a reload or a second run can never extend a plan twice.
     Recovery form: a buyer who paid but never rode the redirect
     back can be sent a ?paid=1&pi={PAYMENT_INTENT} link instead —
     the payment intent is stashed the same way and the SERVER
     resolves it to the Checkout Session before verifying. */
  var STRIPE_PENDING_KEY = "sfStripeSessionV1";
  var STRIPE_PI_KEY = "sfStripePiV1";
  /* M11 (audit, Dec 5, 2026): names the stash (session or PI)
     whose verification the server refused ONLY because a higher
     plan is active (premiumActive) — that payment was never
     bound server-side and stays redeemable after the active
     plan lapses, so the stale-status suppression below must
     not discard it. */
  var STRIPE_DEFER_KEY = "sfStripeDeferredV1";
  /* Hardening (Dec 13, 2026): the return stash now carries the
     moment it was written. suppressStalePayStatus (below) uses
     the age to tell a FRESH return — one tryStripeVerify has
     not consumed yet, e.g. a paid user who just bought an
     upgrade and reloaded before the verify landed — from a
     genuinely stale leftover of a payment that already
     granted. Stashes written before this key existed carry no
     timestamp and count as stale, exactly as before. */
  var STRIPE_STASH_AT_KEY = "sfStripeStashAtV1";
  var STRIPE_STASH_FRESH_MS = 2 * 60 * 60 * 1000;
  function sfHasActivePaidPlan(){
    if (!sfAcct) return false;
    if (sfAcct.plan !== "standard" && sfAcct.plan !== "premium") return false;
    var exp = sfAcct.planExpires ? new Date(sfAcct.planExpires).getTime() : 0;
    return !!(exp && exp > Date.now());
  }
  function clearStripeReturnStash(){
    try { storeSet(STRIPE_PENDING_KEY, ""); } catch (e) {}
    try { storeSet(STRIPE_PI_KEY, ""); } catch (e) {}
    try { storeSet(STRIPE_DEFER_KEY, ""); } catch (e) {}
    try { storeSet(STRIPE_STASH_AT_KEY, ""); } catch (e) {}
  }
  /* True when a return stash exists AND was written within
     the fresh window — i.e. a verify attempt is still owed
     for it. No stash, no timestamp (a legacy leftover) or an
     aged-out timestamp all answer false. */
  function sfStripeStashFresh(){
    var sid = "", pi = "";
    try { sid = storeGet(STRIPE_PENDING_KEY) || ""; } catch (e) { sid = ""; }
    try { pi = storeGet(STRIPE_PI_KEY) || ""; } catch (e) { pi = ""; }
    if (!sid && !pi) return false;
    var at = 0;
    try { at = parseInt(storeGet(STRIPE_STASH_AT_KEY) || "0", 10) || 0; } catch (e) { at = 0; }
    if (!at) return false;
    var age = Date.now() - at;
    return age >= 0 && age < STRIPE_STASH_FRESH_MS;
  }
  /* An account already showing an ACTIVE paid plan can never have
     a payment "we couldn't confirm": a stashed Stripe return id at
     that point is a leftover from the return that granted the plan
     (or an earlier one), and the payFail line rendered under an
     active plan is stale. Clear both stashes and blank the status
     line. Called from renderAcct (signed-in renders only reach
     it) and nowhere else — a signed-out or unpaid visitor keeps
     the pending message exactly as before. */
  function suppressStalePayStatus(){
    if (!sfHasActivePaidPlan()) return;
    var deferred = "";
    try { deferred = storeGet(STRIPE_DEFER_KEY) || ""; } catch (e) { deferred = ""; }
    if (deferred === STRIPE_PENDING_KEY || deferred === STRIPE_PI_KEY) {
      /* M11: the deferred stash is an UNBOUND lower-tier payment
         the server refused only because this higher plan is
         active — it stays redeemable once the plan lapses, so
         suppression clears only the OTHER stash (a bound
         leftover) and the stale message, never the deferred
         one. tryStripeVerify picks it up again on a later load
         once the account no longer shows an active paid plan. */
      try { storeSet(deferred === STRIPE_PENDING_KEY ? STRIPE_PI_KEY : STRIPE_PENDING_KEY, ""); } catch (e) {}
    } else if (sfStripeStashFresh()) {
      /* Hardening (Dec 13, 2026): a FRESH stash is a return
         tryStripeVerify has not consumed yet — the wipe below
         used to destroy it on any signed-in render, so a paid
         user returning from a NEW purchase (a Premium upgrade)
         and reloading before the verify landed lost the
         payment's only receipt and the upgrade never bound.
         The stale message is still blanked; the stash survives
         until a verify consumes it or it ages out of the fresh
         window, after which this suppression treats it as the
         stale leftover it was built for. */
    } else {
      clearStripeReturnStash();
    }
    payStatusMsg("");
  }
  function openSubs(){
    var w = document.getElementById("subsWrap");
    if (w && w.hidden) { w.hidden = false; var b = document.getElementById("btnSubs"); if (b) b.setAttribute("aria-expanded", "true"); }
  }
  function payStatusMsg(key){
    var el = document.getElementById("payStatus");
    if (el) el.textContent = key ? t(key) : "";
    if (key) openSubs();
  }
  function tryStripeVerify(){
    var sid = "";
    try { sid = storeGet(STRIPE_PENDING_KEY) || ""; } catch (e) { sid = ""; }
    var pi = "";
    try { pi = storeGet(STRIPE_PI_KEY) || ""; } catch (e) { pi = ""; }
    if (!sid && !pi) return;
    if (!sfAuthed) { openSubs(); openAuth("signin"); return; }
    var usedKey = sid ? STRIPE_PENDING_KEY : STRIPE_PI_KEY;
    var payload = sid
      ? { action: "sfStripeVerify", sessionId: sid }
      : { action: "sfStripeVerify", paymentIntent: pi };
    sfPost(payload).then(function(d){
      if (d && d.ok) {
        clearStripeReturnStash();
        sfSetAcct(d.account);
        payStatusMsg("payOk");
        var bar = document.getElementById("acctBar");
        if (bar) bar.scrollIntoView({ block: "nearest", behavior: "smooth" });
      } else {
        if (d && d.error && d.error.indexOf("another account") !== -1) storeSet(usedKey, "");
        if (d && d.premiumActive) {
          /* M11: the server refused WITHOUT binding the session
             because a higher plan is active — the payment is
             good and stays redeemable after that plan lapses.
             Mark the stash deferred (suppression keeps it) and
             do not cry failure over a confirmed payment. */
          try { storeSet(STRIPE_DEFER_KEY, usedKey); } catch (e) {}
          payStatusMsg("");
          return;
        }
        payStatusMsg("payFail");
      }
    }).catch(function(){ payStatusMsg("payFail"); });
  }
  function handleStripeReturn(){
    try {
      var q = String((typeof location !== "undefined" && location.search) || "");
      var parts = q.replace(/^\?/, "").split("&");
      var paid = false, sid = "", pi = "";
      for (var i = 0; i < parts.length; i++) {
        var kv = parts[i].split("=");
        if (kv[0] === "paid" && kv[1] === "1") paid = true;
        if (kv[0] === "session_id") { try { sid = decodeURIComponent(kv[1] || ""); } catch (e) { sid = ""; } }
        if (kv[0] === "pi") { try { pi = decodeURIComponent(kv[1] || ""); } catch (e) { pi = ""; } }
      }
      if (paid && sid) {
        storeSet(STRIPE_PENDING_KEY, sid);
        try { storeSet(STRIPE_STASH_AT_KEY, String(Date.now())); } catch (e) {}
        try { if (typeof history !== "undefined" && history.replaceState) history.replaceState(null, "", location.pathname); } catch (e) {}
      } else if (paid && pi) {
        storeSet(STRIPE_PI_KEY, pi);
        try { storeSet(STRIPE_STASH_AT_KEY, String(Date.now())); } catch (e) {}
        try { if (typeof history !== "undefined" && history.replaceState) history.replaceState(null, "", location.pathname); } catch (e) {}
      }
    } catch (e) {}
    tryStripeVerify();
  }
  function payTest(){
    if (!pendingPlan || !sfAuthed) return;
    sfPost({ action: "sfActivateTest", plan: pendingPlan }).then(function(d){
      if (!d || !d.ok) return;
      pendingPlan = null;
      document.getElementById("checkoutPanel").hidden = true;
      sfSetAcct(d.account);
      document.getElementById("acctBar").scrollIntoView({ block: "nearest", behavior: "smooth" });
    }).catch(function(){});
  }
  /* ---------- offline pack: RETIRED (L1 round 9) ----------
     The round-5 design downloaded a signed product pack and
     served it offline under a signed lease checked against
     localStorage and the device clock. Marcus's round-8 spec
     (and the owner's decision) retire that authority: mutable
     browser storage and a rollbackable clock are not an
     entitlement proof, and the signed-lease platform is NOT
     being built. The minimal fail-closed repair:
       - no pack is downloaded (the download handler and its
         affordance are removed);
       - no record is ever served offline (lookupBarcode
         answers the offline error instead — see there);
       - any pack stored by an earlier version is PURGED on
         sight, so stale bytes can never be revived.
     sfPackPurge / renderPackStatus remain as the single
     retirement point every account render passes through. */
  function sfPackPurge(){
    storeSet(SF_PACK_KEY, "");
  }
  function renderPackStatus(msg){
    sfPackPurge();
    var el = document.getElementById("packStatus");
    if (!el) return;
    el.textContent = msg || t("packNone");
  }
  function renderLibraryProduct(code, hit){
    scanStatus("");
    closeScanPanel();
    document.getElementById("foodText").value = hit.ingredients;
    var hitExtra = sfHitExtra(hit) || {}; hitExtra.sourceUrl = "https://world.openfoodfacts.org/product/" + encodeURIComponent(code);
    noteScanCompleted();
    recordScan(code, hit.name || t("offName"), runFood(null, hit.name || t("offName"), hitExtra));
    document.getElementById("foodResult").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  document.getElementById("authToggle").addEventListener("click", function(ev){ ev.preventDefault(); openAuth(authMode === "signin" ? "signup" : "signin"); });
  document.getElementById("authForgot").addEventListener("click", function(ev){ ev.preventDefault(); var rb = document.getElementById("resetBox"); if (rb) rb.hidden = false; });
  document.getElementById("btnResetGo").addEventListener("click", submitResetRequest);
  document.getElementById("btnAuthGo").addEventListener("click", submitAuth);
  var btnVerifyGo = document.getElementById("btnVerifyGo");
  if (btnVerifyGo) btnVerifyGo.addEventListener("click", submitVerify);
  var btnVerifyResend = document.getElementById("btnVerifyResend");
  if (btnVerifyResend) btnVerifyResend.addEventListener("click", function(ev){ if (ev && ev.preventDefault) ev.preventDefault(); resendVerify(); });
  document.getElementById("authPass").addEventListener("keydown", function(ev){ if (ev.key === "Enter") submitAuth(); });
  document.getElementById("btnGetStandard6").addEventListener("click", function(){ openCheckout("standard6"); });
  document.getElementById("btnGetStandard12").addEventListener("click", function(){ openCheckout("standard12"); });
  document.getElementById("btnGetPremium").addEventListener("click", function(){ openCheckout("premium"); });
  document.getElementById("btnPayTest").addEventListener("click", payTest);
  document.getElementById("btnPromo").addEventListener("click", redeemPromo);
  document.getElementById("promoInput").addEventListener("keydown", function(ev){ if (ev.key === "Enter") redeemPromo(); });
  /* ============ RECEIPT SCAN (OFF THE LIVE PAGE since Nov 30, 2026) ============
     Tom ordered Nov 30, 2026 (21:40 ET): "Take it off until we can do
     more testing and figure out if it's stable enough to add." The
     section, its pricing add-on card and all wiring are removed; the
     functions below are kept unused for the off-page testing round.
     Original build note: Tom ordered Nov 30, 2026: build it, self-test it, and it only
     releases after HE phone-tests it — so the section carries a
     NEW — IN TESTING badge. OCR is tesseract.js running ON THE PHONE
     (chosen over a cloud vision model after a head-to-head test:
     item-line accuracy was equal where it matters — 21/21 item lines
     across clean / abbreviated / photo-style test receipts — and the
     photo never leaves the device; a cloud key also cannot live in
     this page). Item lines are cleaned, store abbreviations expanded
     for the search only, then matched by name: our library first
     (sfMatchNames), then Open Food Facts name search. Matched items
     get the normal verdict + family allergen checks against ALL
     named profiles. Unmatched items are listed as "couldn't match"
     — never a guessed verdict. Gate (Tom's pricing): ONE free demo
     receipt scan (account-side via sfReceiptDemo when signed in,
     on-device when signed out; the demo is only spent once a photo
     actually yields items); after that the section presents the
     +$5/yr add-on, still NOT buyable until the receipt release. */
  var RCPT_DEMO_KEY = "sfReceiptFreeUsedV1";
  var rcptBusy = false;
  var RCPT_ABBR = { ntlla: "nutella", mlk: "milk", whl: "whole", lrg: "large", dz: "dozen", brd: "bread", wht: "white", chdr: "cheddar", chz: "cheese", grnd: "ground", bf: "beef", chkn: "chicken", brst: "breast", clsc: "", choc: "chocolate", btr: "butter", hny: "honey", crm: "cream", org: "organic", van: "vanilla", appl: "apple", pnut: "peanut", frsh: "fresh", hs: "" };
  var RCPT_SKIP = /(subtotal|sub-total|total|tax|change|cash|visa|mastercard|amex|discover|debit|credit|card|thank|customer copy|receipt|tel\b|phone|www\.|https?|cashier|clerk|register|balance|amount due|items?\s+sold|approval|auth\b|tender|loyalty|you saved|points|ending in|\bstreet\b|\bst\.?\b|\bavenue\b|\bave\.?\b|\broad\b|\brd\.?\b|\bblvd\b|\blane\b|\bln\.?\b|\bdrive\b|\bdr\.?\b|\bsuite\b|\bhwy\b|\bhighway\b|\b\d{5}(-\d{4})?\b)/i;
  var RCPT_STOP = { the: 1, and: 1, with: 1, for: 1, of: 1, in: 1 };
  var RCPT_SIZE = { oz: 1, lb: 1, lbs: 1, g: 1, kg: 1, ml: 1, l: 1, cl: 1, ct: 1, gal: 1, gallon: 1, gallons: 1, dozen: 1, dz: 1, pack: 1, pk: 1, x: 1, count: 1 };
  function rcptStatus(msg){ var e = document.getElementById("rcptStatus"); if (e) e.textContent = msg || ""; }
  function rcptToks(s){
    return String(s || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/)
      .filter(function(w){ return w && !/^\d+$/.test(w) && !RCPT_STOP[w] && !RCPT_SIZE[w]; });
  }
  function rcptScore(q, name){
    var qt = rcptToks(q), rt = rcptToks(name);
    if (!qt.length || !rt.length) return 0;
    var m = 0;
    qt.forEach(function(w){ if (rt.indexOf(w) !== -1) m++; });
    return m / qt.length;
  }
  function rcptExpand(name){
    return name.toLowerCase().split(/\s+/).map(function(w){
      if (w === "coke") return "coca-cola";
      return (w in RCPT_ABBR) ? RCPT_ABBR[w] : w;
    }).filter(function(w){ return w && !/\d/.test(w); }).join(" ");
  }
  function rcptParse(text){
    var out = [], seen = {};
    String(text || "").split(/\r?\n/).forEach(function(line){
      var raw = line.replace(/\s+/g, " ").trim();
      if (raw.length < 3 || !/[a-zA-Z]{3,}/.test(raw)) return;
      if (/^[-=*_.\s]+$/.test(raw)) return;
      if (RCPT_SKIP.test(raw)) return;
      if (/\d{1,2}\/\d{1,2}\/\d{2,4}/.test(raw)) return;
      /* Item lines carry a price or a size; header/footer lines
         (store name, slogans) carry neither — requiring one of the
         two keeps letterhead out of the item list. */
      if (!/\d+[.,]\d{2}\s*[A-Z]?\s*$/.test(raw) && !/\d+\s*(oz|lb|lbs|g|kg|ml|l|ct|gal|pk|pack)\b/i.test(raw)) return;
      var name = raw;
      name = name.replace(/\s+\d+\s*[@x]\s*\d+[.,]\d{2}.*$/, "");
      name = name.replace(/\s+\d+[.,]\d{2}\s*[A-Z]?\s*$/, "");
      name = name.replace(/^\d{4,}\s+/, "");
      name = name.replace(/^\d+\s*[xX]\s+/, "");
      name = name.replace(/[^a-zA-Z0-9 &'-]+/g, " ").replace(/\s+/g, " ").trim();
      if (name.replace(/[^a-zA-Z]/g, "").length < 3) return;
      var key = name.toLowerCase();
      if (seen[key]) return;
      seen[key] = 1;
      out.push({ raw: raw, name: name, query: rcptExpand(name) });
    });
    return out.slice(0, 40);
  }
  function rcptHasAddon(){ return !!(sfAcct && sfAcct.addons && sfAcct.addons.receipt); }
  function rcptGatePeek(){
    if (rcptHasAddon()) return Promise.resolve({ allowed: true, via: "addon" });
    if (sfAuthed) {
      return sfPost({ action: "sfReceiptDemo" }).then(function(d){
        if (d && d.ok) return { allowed: !!d.allowed, via: d.via || "demo" };
        return { allowed: storeGet(RCPT_DEMO_KEY) !== "1", via: "device" };
      }).catch(function(){ return { allowed: storeGet(RCPT_DEMO_KEY) !== "1", via: "device" }; });
    }
    return Promise.resolve({ allowed: storeGet(RCPT_DEMO_KEY) !== "1", via: "device" });
  }
  function rcptGateConsume(via){
    if (via === "addon") return Promise.resolve(true);
    if (via === "demo" && sfAuthed) {
      return sfPost({ action: "sfReceiptDemo", consume: true })
        .then(function(d){ return !!(d && d.ok && d.allowed); }).catch(function(){ return false; });
    }
    storeSet(RCPT_DEMO_KEY, "1");
    return Promise.resolve(true);
  }
  function renderRcptGate(){
    var note = document.getElementById("rcptGateNote");
    if (!note) return;
    if (rcptHasAddon()) { note.textContent = ""; return; }
    rcptGatePeek().then(function(g){
      note.textContent = g.allowed ? t("rcptDemoNote") : (t("rcptDemoUsed") + " " + t("rcptGateAddon"));
    }).catch(function(){});
  }
  function showRcptGate(){
    document.getElementById("rcptResults").innerHTML =
      '<div class="tiercard"><h3>🧾 ' + esc(t("rcptTitle")) + '</h3>' +
      '<div class="price">+$5<span style="font-size:.95rem;font-weight:600"> /year</span></div>' +
      '<p style="font-size:.95rem;margin:8px 0 12px">' + esc(t("rcptGateAddon")) + '</p>' +
      '<button type="button" disabled>' + esc(t("rcptBtn")) + '</button></div>';
    renderRcptGate();
  }
  function rcptLoadTesseract(){
    if (typeof Tesseract !== "undefined") return Promise.resolve();
    return new Promise(function(resolve, reject){
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.0.5/dist/tesseract.min.js";
      s.onload = function(){ resolve(); };
      s.onerror = function(){ reject(new Error("ocr load failed")); };
      document.head.appendChild(s);
    });
  }
  function rcptOCR(file){
    return rcptLoadTesseract().then(function(){
      return createImageBitmap(file).then(function(bmp){
        var scale = Math.min(1, 1600 / bmp.width);
        var cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(bmp.width * scale));
        cv.height = Math.max(1, Math.round(bmp.height * scale));
        cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
        return Tesseract.createWorker("eng", 1, { logger: function(m){
          if (m.status === "recognizing text") rcptStatus(t("rcptReading") + " " + Math.round((m.progress || 0) * 100) + "%");
        } }).then(function(worker){
          return worker.recognize(cv).then(function(res){
            return worker.terminate().then(function(){ return res.data.text; });
          });
        });
      });
    });
  }
  function rcptOffSearch(query, attempt){
    var url = "https://world.openfoodfacts.org/api/v2/search?search_terms=" + encodeURIComponent(query) +
      "&page_size=5&fields=code,product_name,product_name_en,ingredients_text_en,ingredients_text,allergens_tags,brands,nutriments,nutriscore_score,nutriscore_grade";
    return fetch(url).then(function(r){
      if (!r.ok) throw new Error("off search " + r.status);
      return r.json();
    }).then(function(d){
      var best = null;
      ((d && d.products) || []).forEach(function(p){
        var ing = p.ingredients_text_en || p.ingredients_text || "";
        if (!String(ing).trim()) return;
        var nm = p.product_name_en || p.product_name || "";
        var sc = rcptScore(query, nm);
        if (sc >= 0.7 && (!best || sc > best.sc)) best = { p: p, ing: ing, nm: nm };
      });
      return best;
    }).catch(function(){
      /* OFF's search endpoint is intermittently 503 — one retry
         before the item honestly lands as unmatched. */
      if (!attempt) return new Promise(function(res){ setTimeout(res, 1500); }).then(function(){ return rcptOffSearch(query, 1); });
      return null;
    });
  }
  function rcptMatchAll(items){
    return sfPost({ action: "sfMatchNames", names: items.map(function(it){ return it.query; }) }).then(function(d){
      var matches = (d && d.ok && Array.isArray(d.matches)) ? d.matches : [];
      var jobs = items.map(function(it, i){
        var m = matches[i];
        if (m && m.hit) {
          it.matched = { code: m.hit.code, name: m.hit.product.name || "", via: "library", product: m.hit.product };
          return Promise.resolve();
        }
        return rcptOffSearch(it.query).then(function(best){
          if (!best) return;
          var prod = best.p;
          var merged = mergeAllergenLists(allergensFromText(best.ing), allergensFromTags(offAllergenTags(prod)));
          var algChecked = Array.isArray(prod.allergens_tags);
          var ironInfo = ironFromNutriments(prod.nutriments);
          var caloriesInfo = packageFromProduct(prod, caloriesFromNutriments(prod.nutriments));
          var nutriInfo = nutriScoreFromProduct(prod);
          it.matched = { code: String(prod.code || ""), name: best.nm, via: "off",
            product: { name: best.nm, ingredients: best.ing, allergens: merged, allergensChecked: algChecked, iron: ironInfo, calories: caloriesInfo, nutriscore: nutriInfo } };
        });
      });
      return Promise.all(jobs);
    });
  }
  function renderReceipt(items){
    var matched = items.filter(function(it){ return it.matched; });
    var unmatched = items.filter(function(it){ return !it.matched; });
    matched.forEach(function(it){
      var rec = it.matched.product;
      it.r = analyzeFood(rec.ingredients, sfHitExtra(rec));
    });
    var flagged = matched.filter(function(it){ return it.r.flags.length > 0; });
    var html = '<div class="scanmsg"><b>' + esc(t("rcptSummary").replace("{n}", String(matched.length)).replace("{k}", String(flagged.length))) + '</b>' +
      (unmatched.length ? '<br>' + esc(t("rcptNotMatched").replace("{u}", String(unmatched.length))) : '') + '</div>';
    matched.forEach(function(it){
      html += '<div class="histrow"><div class="hmain"><div class="hname">' + esc(it.name) + '</div>' +
        '<div class="hmeta">' + esc(t("rcptMatchedAs").replace("{n}", it.matched.name || "")) + '</div></div>' +
        (it.r.nutriscore && typeof it.r.nutriscore.score100 === "number" ? '<span class="nschip ' + nutriBandClass(it.r.nutriscore.score100) + '">' + it.r.nutriscore.score100 + '</span>' : '') + '</div>';
      if (it.r.allergens.length) {
        html += '<div class="chips" style="margin:2px 0 8px">' + it.r.allergens.map(function(a){ return '<span class="chip">' + esc(aName(a)) + '</span>'; }).join("") + '</div>';
      }
    });
    unmatched.forEach(function(it){
      html += '<div class="histrow"><div class="hmain"><div class="hname">' + esc(it.name) + '</div>' +
        '<div class="hmeta">❓ ' + esc(t("rcptUnmatched")) + '</div></div></div>';
    });
    document.getElementById("rcptResults").innerHTML = html;
    recordScan("", t("rcptHistName").replace("{n}", String(items.length)), {});
    document.getElementById("receiptCard").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function runReceipt(file){
    if (rcptBusy || !file) return;
    rcptBusy = true;
    var btns = [document.getElementById("btnReceiptCam"), document.getElementById("btnReceiptGal")];
    btns.forEach(function(b){ if (b) b.disabled = true; });
    var resBox = document.getElementById("rcptResults");
    resBox.innerHTML = "";
    function done(){ rcptBusy = false; btns.forEach(function(b){ if (b) b.disabled = false; }); rcptStatus(""); }
    rcptGatePeek().then(function(gate){
      if (!gate.allowed) { showRcptGate(); done(); return; }
      rcptStatus(t("rcptReading"));
      return rcptOCR(file).then(function(text){
        var items = rcptParse(text);
        if (!items.length) {
          resBox.innerHTML = '<p class="desc">' + esc(t("rcptNoItems")) + '</p>';
          done();
          return;
        }
        return rcptGateConsume(gate.via).then(function(){
          rcptStatus(t("rcptChecking").replace("{n}", String(items.length)));
          return rcptMatchAll(items).then(function(){
            renderReceipt(items);
            renderRcptGate();
            done();
          });
        });
      });
    }).catch(function(){
      resBox.innerHTML = '<p class="desc">' + esc(t("rcptErr")) + '</p>';
      done();
    });
  }
  /* WIRING REMOVED Nov 30, 2026 (Tom's order): the receipt section
     markup, its file inputs/buttons and the pricing add-on card are
     OFF the live page while stability testing continues off-page.
     The pipeline functions above stay in the file, unused and
     unreachable — nothing receipt-related renders or can trigger.
     To revive: restore the section markup + pricing card + the
     button/change wiring that used to stand here. */
  function shareFood(){
    if (!lastFood) return;
    var text = buildShareText(lastFood.r, { foodName: lastFood.foodName });
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share({ title: "Scan This Item", text: text }).catch(function(){});
      return;
    }
    if (!downloadCardImage(lastFood)) {
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function(){
          var sb = document.getElementById("btnShareFood");
          if (sb) { var old = sb.textContent; sb.textContent = "✅ " + t("copied"); setTimeout(function(){ sb.textContent = old; }, 1800); }
        }).catch(function(){});
      }
    }
  }
  function downloadCardImage(lf){
    try {
      var cv = document.createElement("canvas"); cv.width = 900; cv.height = 1180;
      var cx = cv.getContext("2d"); if (!cx) return false;
      var r = lf.r, drawn = false, logoImg = new Image();
      function draw(){
        if (drawn) return; drawn = true;
        cx.fillStyle = "#ffffff"; cx.fillRect(0, 0, 900, 1180);
        if (logoImg.complete && logoImg.naturalWidth) {
          var lw = 300, lh = Math.round(300 * logoImg.naturalHeight / logoImg.naturalWidth);
          cx.drawImage(logoImg, 450 - lw / 2, 18, lw, lh);
        }
        cx.fillStyle = "#16283f"; cx.font = "800 62px Arial"; cx.textAlign = "center";
        cx.fillText("Scan This Item", 450, 300);
        cx.fillStyle = "#4c5f4e"; cx.font = "700 38px Arial";
        cx.fillText("Food Scanning App", 450, 352);
        cx.fillText(lf.foodName || sampleName(lf.sampleKey), 450, 424);
        if (r.nutriscore && typeof r.nutriscore.score100 === "number") {
          cx.fillStyle = "#4c5f4e"; cx.font = "700 34px Arial"; cx.textAlign = "center";
          cx.fillText(t(r.nutriscore.computed ? "nutriScoreComputed" : "nutriScore"), 450, 500);
          var nsBandCols = { "g-a": "#038141", "g-b": "#85bb2f", "g-c": "#c9a100", "g-d": "#ee8100", "g-e": "#e63e11" };
          cx.fillStyle = nsBandCols[nutriBandClass(r.nutriscore.score100)]; cx.font = "800 76px Arial";
          cx.fillText(r.nutriscore.score100 + "/100", 450, 582);
          var nsGrad = cx.createLinearGradient(70, 0, 830, 0);
          nsGrad.addColorStop(0, "#e63e11"); nsGrad.addColorStop(0.35, "#ee8100"); nsGrad.addColorStop(0.62, "#fecb02"); nsGrad.addColorStop(1, "#038141");
          cx.fillStyle = nsGrad;
          if (cx.roundRect) { cx.beginPath(); cx.roundRect(70, 606, 760, 26, 13); cx.fill(); } else cx.fillRect(70, 606, 760, 26);
          cx.fillStyle = "#263238"; cx.fillRect(70 + 7.6 * r.nutriscore.score100 - 3, 596, 6, 46);
        }
        var cats = [ [t("catAdd"), r.cats.add.level], [t("catSugar"), r.cats.sugar.level], [t("catFat"), r.cats.fat.level] ];
        cx.textAlign = "left";
        cats.forEach(function(c, i){
          var y = 660 + i * 118, pct = (c[1] === 2 ? 92 : (c[1] === 1 ? 52 : 10));
          cx.fillStyle = "#1c2b1e"; cx.font = "700 38px Arial"; cx.fillText(c[0], 70, y);
          var grad = cx.createLinearGradient(70, 0, 830, 0);
          grad.addColorStop(0, "#43a047"); grad.addColorStop(0.5, "#fdd835"); grad.addColorStop(1, "#e53935");
          cx.fillStyle = grad;
          if (cx.roundRect) { cx.beginPath(); cx.roundRect(70, y + 22, 760, 34, 17); cx.fill(); } else cx.fillRect(70, y + 22, 760, 34);
          cx.fillStyle = "#263238"; cx.fillRect(70 + 7.6 * pct - 3, y + 12, 6, 54);
        });
        if (cv.toBlob) {
          cv.toBlob(function(blob){
            if (!blob) return;
            var a = document.createElement("a");
            a.href = URL.createObjectURL(blob); a.download = "scan-this-item.png";
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
          });
        }
      }
      logoImg.onload = draw; logoImg.onerror = draw;
      logoImg.src = "logo.webp";
      setTimeout(draw, 700);
      return true;
    } catch (e) { return false; }
  }
  document.getElementById("btnAnalyze").addEventListener("click", function(){ runFood(null); });
  /* ============ BARCODE SCANNER (camera BarcodeDetector + manual entry, Open Food Facts) ============ */
  var scanStream = null, scanDetector = null, scanRAF = 0;
  var scanZxingReader = null, scanZxingLoading = false;
  /* Tunables (also read by the test harness): a camera that never
     answers and a detector that only ever errors must FAIL LOUDLY —
     a dead black panel is the one outcome this scanner must never give. */
  var SCAN_CAM_TIMEOUT_MS = 7000, SCAN_ZXING_TIMEOUT_MS = 12000, SCAN_DETECT_MAX_ERRORS = 12;
  function scanStatus(msg){
    var s = document.getElementById("scanStatus");
    s.textContent = msg || "";
    s.className = "scanstatus" + (msg ? " show" : "");
  }
  function stopScanCamera(){
    if (scanRAF) { cancelAnimationFrame(scanRAF); scanRAF = 0; }
    if (scanZxingReader) { try { scanZxingReader.reset(); } catch (e) {} scanZxingReader = null; }
    if (scanStream) { scanStream.getTracks().forEach(function(tr){ tr.stop(); }); scanStream = null; }
    var v = document.getElementById("scanVideo");
    v.className = "";
    try { v.srcObject = null; } catch (e) {}
  }
  function closeScanPanel(){
    stopScanCamera();
    scanStatus("");
    document.getElementById("scanPanel").className = "scanpanel";
  }
  function openScanPanel(){
    document.getElementById("scanPanel").className = "scanpanel show";
    document.getElementById("scanPanel").scrollIntoView({ block: "nearest", behavior: "smooth" });
    startScanCamera();
  }
  function routeScan(code){ lookupBarcode(code); }
  /* Scan category: food (default) or cosmetics. The choice rides
     every gated lookup (payload.cat); the server treats cosmetics
     as the Premium feature and withholds the data otherwise.
     Remembered on this device. */
  var scanCat = "food";
  try { if (storeGet("sfScanCatV1") === "beauty") scanCat = "beauty"; } catch (e) {}
  function renderCatChoice(){
    /* Two toggle pairs share the one scanCat state: the main-page row
       (catFoodMain/catBeautyMain, visible before any scan) and the
       in-camera row (catFood/catBeauty). Painting both keeps them in sync. */
    var pairs = [["catFood", "food"], ["catBeauty", "beauty"], ["catFoodMain", "food"], ["catBeautyMain", "beauty"]];
    for (var i = 0; i < pairs.length; i++){
      var el = document.getElementById(pairs[i][0]);
      if (el) el.className = scanCat === pairs[i][1] ? "on" : "";
    }
  }
  function setScanCat(c){
    scanCat = (c === "beauty") ? "beauty" : "food";
    try { storeSet("sfScanCatV1", scanCat); } catch (e) {}
    renderCatChoice();
  }
  function startScanCamera(){
    stopScanCamera();
    var note = document.getElementById("scanCamNote");
    /* FAIL LOUDLY: big amber note + the cursor lands in the barcode
       box, so the next step (type the numbers) is right there. */
    function camFail(){
      stopScanCamera();
      note.textContent = t("camOff");
      note.className = "scancamnote show";
      var inp = document.getElementById("barcodeInput");
      if (inp) { try { inp.focus(); } catch (e) {} }
    }
    note.className = "scancamnote"; note.textContent = "";
    if (typeof window === "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camFail(); return; }
    if ("BarcodeDetector" in window) { startNativeScanner(camFail); return; }
    startZxingScanner(camFail);
  }
  function startNativeScanner(camFail){
    var v = document.getElementById("scanVideo");
    try { scanDetector = new window.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"] }); }
    catch (e) {
      try { scanDetector = new window.BarcodeDetector(); }
      catch (e2) { camFail(); return; }
    }
    var settled = false;
    /* Some browsers/WebViews leave getUserMedia hanging forever —
       race it against a timeout so the panel never sits dead. */
    var timer = setTimeout(function(){ if (!settled) { settled = true; camFail(); } }, SCAN_CAM_TIMEOUT_MS);
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then(function(stream){
      if (settled) { stream.getTracks().forEach(function(tr){ tr.stop(); }); return; }
      settled = true; clearTimeout(timer);
      if (document.getElementById("scanPanel").className.indexOf("show") === -1) { stream.getTracks().forEach(function(tr){ tr.stop(); }); return; }
      scanStream = stream;
      v.srcObject = stream;
      v.className = "on";
      /* srcObject alone does not always start playback; without frames
         the detector never runs and the scanner looks dead. */
      try { var pr = v.play(); if (pr && pr.catch) pr.catch(function(){ camFail(); }); } catch (e) {}
      var lastTry = 0, errCount = 0;
      function loop(ts){
        if (!scanStream) return;
        scanRAF = requestAnimationFrame(loop);
        if (!ts || ts - lastTry < 250 || v.readyState < 2) return;
        lastTry = ts;
        scanDetector.detect(v).then(function(codes){
          errCount = 0;
          if (codes && codes.length && codes[0].rawValue) {
            var code = String(codes[0].rawValue).replace(/\D/g, "");
            if (code) { stopScanCamera(); routeScan(code); }
          }
        }).catch(function(){
          /* A detector that rejects on every frame used to spin
             silently forever. Count the failures and say so. */
          errCount++;
          if (errCount >= SCAN_DETECT_MAX_ERRORS) camFail();
        });
      }
      scanRAF = requestAnimationFrame(loop);
    }).catch(function(){ if (!settled) { settled = true; clearTimeout(timer); camFail(); } });
  }
  /* Fallback decoder for browsers/WebViews that have a camera but no
     BarcodeDetector (Firefox, many in-app browsers): ZXing, loaded
     lazily from a CDN ONLY in that case. Any failure — CDN blocked,
     camera denied, API changed — lands on the same loud camFail. */
  function startZxingScanner(camFail){
    var v = document.getElementById("scanVideo");
    function begin(){
      if (document.getElementById("scanPanel").className.indexOf("show") === -1) return;
      try {
        var Reader = window.ZXing && window.ZXing.BrowserMultiFormatReader;
        if (!Reader) { camFail(); return; }
        scanZxingReader = new Reader();
        v.className = "on";
        var p = scanZxingReader.decodeFromVideoDevice(null, v, function(result){
          if (!result) return;
          var raw = "";
          try { raw = result.getText ? result.getText() : String(result.text || ""); } catch (e) {}
          var code = String(raw || "").replace(/\D/g, "");
          if (code) { stopScanCamera(); routeScan(code); }
        });
        if (p && p.catch) p.catch(function(){ camFail(); });
      } catch (e) { camFail(); }
    }
    if (window.ZXing && window.ZXing.BrowserMultiFormatReader) { begin(); return; }
    if (scanZxingLoading) return;
    scanZxingLoading = true;
    var done = false;
    var timer = setTimeout(function(){ if (!done) { done = true; scanZxingLoading = false; camFail(); } }, SCAN_ZXING_TIMEOUT_MS);
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";
    s.onload = function(){ if (done) return; done = true; scanZxingLoading = false; clearTimeout(timer); begin(); };
    s.onerror = function(){ if (done) return; done = true; scanZxingLoading = false; clearTimeout(timer); camFail(); };
    (document.head || document.body).appendChild(s);
  }
  function showScanMessage(html){
    closeScanPanel();
    var box = document.getElementById("foodResult");
    box.innerHTML = html;
    box.className = "fresult show";
    document.getElementById("food").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  /* ============ OUR OWN LIBRARY (server cache via ?sf=1) ============
     Products the SERVER fetches from an Open * Facts database are
     stored in the Scan This Item library server-side; repeat scans
     answer from OUR copy first. The page only ever READS the
     library: writes moved server-side with audit fix M4 (Dec 5,
     2026) — the old public write endpoint let anyone poison the
     shared cache. Any failure here just falls through to the live
     lookup. */
  function sfPost(payload){
    /* Round 5E (L5): same-origin credentials (the session
       cookie) plus the in-memory CSRF token on every call;
       payloads never carry a bearer token. */
    var headers = { "Content-Type": "application/json", "X-SF-Requested-With": "1" };
    if (sfCsrf) headers["X-SF-CSRF"] = sfCsrf;
    return fetch("/api/luna-games?sf=1", { method: "POST", credentials: "same-origin", headers: headers, body: JSON.stringify(payload) })
      .then(function(res){ return res.json(); });
  }
  /* Allergen extras for a library hit. Records stored before the
     allergen fields existed have no allergensChecked flag: their
     allergen data was never verified against the structured tags,
     so they count as UNCHECKED (the
     incomplete-data note) — not an all-clear. The stored allergen
     list still merges into the result, so no warning is lost. */
  function sfHitExtra(hit){
    if (!hit) return null;
    var ex = { allergens: Array.isArray(hit.allergens) ? hit.allergens : [], allergensChecked: hit.allergensChecked === true };
    /* Records stored before iron existed have no iron key — those
       hits simply render without the iron row. */
    if ("iron" in hit) ex.iron = (hit.iron && typeof hit.iron.mg === "number" && hit.iron.mg > 0) ? hit.iron : null;
    /* Same rule for calories: no key = no calories line; a stored
       null (or an unusable value) renders nothing — there is no
       not-listed variant for this line. */
    if ("calories" in hit) ex.calories = caloriesClean(hit.calories);
    /* Same rule for the nutrition score: no key = no nutrition
       row; a stored null renders the not-provided line. */
    if ("nutriscore" in hit) ex.nutriscore = nutriClean(hit.nutriscore);
    return ex;
  }
  /* A library/pack record is SCORE-STALE when it was stored before
     the 0-100 gauge existed: either it has no nutriscore key at all
     (pre-score era), or its nutriscore is a grade-only object left by
     the short-lived A-E bar build ({grade, computed} with no
     score100), which nutriClean() now reads as null. Either way the
     record would render "not provided" forever, even when the live
     Open Food Facts record HAS a score (e.g. Ripples chips, stored
     as {grade:"d"} during the bar window). A stored null is NOT
     stale: a live lookup already found no usable score then.
     Stale records get one live refresh (the server re-caches its
     own fetch, M4) — and if the live lookup fails, the stored
     copy still renders as before. */
  function sfHitScoreStale(hit){
    if (!hit) return false;
    if (!("nutriscore" in hit)) return true;
    if (!("calories" in hit)) return true;
    var ns = hit.nutriscore;
    return !!(ns && typeof ns === "object" && nutriClean(ns) === null);
  }
  function lookupBarcode(code){
    code = String(code || "").replace(/\D/g, "");
    if (!code) return;
    /* Free-scan limit (Tom's model, Dec 2, 2026; lifetime since
       Dec 4, 2026): the first 3 completed scans EVER are free;
       from the 4th, show the plans instead of running the lookup.
       Paid/trial plans and promo codes skip the limit
       (hasUnlimitedScans).
       M3 round 5 exception: a LOCALLY EXPIRED FOUNDING100 is
       only a sync hint — the server may still hold it active
       (device clock vs grant clock), so the lookup goes ONLINE
       before any paywall is shown, even at the local cap. The
       paywall comes back only if the server itself reports
       the grant expired / the limit. */
    var promoRaw = promoStoredRaw();
    var promoSyncHint = !!(promoRaw && promoRaw.code && PROMO_CODES[promoRaw.code] && Date.now() >= promoRaw.expires);
    /* L1 round 9 (Marcus spec): OFFLINE IS FAIL-CLOSED. The
       round-5 design served records from a downloaded pack
       while offline, authorized by a signed lease checked
       against mutable localStorage and the device clock —
       both editable by anyone with the device, so neither is
       an authority. The minimal repair removes offline
       serving entirely: no pack is read, no record is served,
       and the lookup answers the clear offline error. Online
       lookup through the server gate is the only path. */
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      document.getElementById("prodMiss").className = "prodmiss";
      scanStatus("");
      showScanMessage('<div class="scanmsg">' + esc(t("offOfflineMiss")) + "</div>");
      return;
    }
    if (scanLimitReached() && !promoSyncHint) { showPaywall(); return; }
    document.getElementById("prodMiss").className = "prodmiss";
    scanStatus(t("lookingUp"));
    var startRegion = region;
    /* Barcodes starting with 2 are printed by the store itself
       (fresh counter / deli / variable-weight items) — they exist in
       NO product database, so say that instead of a bare "not found". */
    function notFoundMsg(){
      return (code && code.charAt(0) === "2") ? t("offNotFoundStore") : t("offNotFound");
    }
    /* Total-miss panel (Dec 19, 2026): the miss message plus the
       two ways forward RIGHT THERE — paste the ingredients from
       the label, or search by product name — instead of burying
       both under the "More ways to check" fold. The buttons open
       that section and land the shopper on the exact field. */
    function openMoreWays(){
      var w = document.getElementById("moreWays");
      if (w && w.hidden) {
        w.hidden = false;
        var b = document.getElementById("btnMoreWays");
        if (b) b.setAttribute("aria-expanded", "true");
      }
    }
    function showNotFoundPanel(msg){
      scanStatus("");
      showScanMessage('<div class="scanmsg">' + esc(msg) + "</div>" +
        '<div class="styrow" style="margin-top:10px;justify-content:center">' +
        '<button type="button" id="nfPasteBtn">' + esc(t("nfPaste")) + "</button>" +
        '<button type="button" id="nfNameBtn">' + esc(t("nfName")) + "</button></div>");
      var pb = document.getElementById("nfPasteBtn");
      if (pb) pb.addEventListener("click", function(){
        openMoreWays();
        var ta = document.getElementById("foodText");
        if (ta) { ta.scrollIntoView({ block: "nearest", behavior: "smooth" }); ta.focus(); }
      });
      var nb = document.getElementById("nfNameBtn");
      if (nb) nb.addEventListener("click", function(){
        openMoreWays();
        var ni = document.getElementById("prodName");
        if (ni) { ni.scrollIntoView({ block: "nearest", behavior: "smooth" }); ni.focus(); }
      });
    }
    function offNotFound(){
      scanStatus("");
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        showScanMessage('<div class="scanmsg">' + esc(t("offOfflineMiss")) + "</div>");
        return;
      }
      if (scanCat === "beauty") {
        showNotFoundPanel(t("cosmeticsNotFound"));
        return;
      }
      showNotFoundPanel(notFoundMsg());
    }
    /* Cosmetics upsell, in the paywall's shape: the product EXISTS
       in Open Beauty Facts but cosmetics data is Premium-only, so
       the server withheld it — point at the plans. */
    function showCosmeticsLocked(){
      scanStatus("");
      closeScanPanel();
      showScanMessage('<div class="scanmsg">' + esc(t("cosmeticsLocked")) + '</div><div class="scanmsg" style="font-size:.85rem;font-weight:400;opacity:.8;margin-top:8px">' + esc(t("cosmeticsCoverage")) + "</div>");
      var w = document.getElementById("subsWrap");
      if (w && w.hidden) { w.hidden = false; document.getElementById("btnSubs").setAttribute("aria-expanded", "true"); }
      var card = document.getElementById("premiumCard");
      if (card) card.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    /* Cosmetics result renderer — the label facts (name, brand,
       the INCI ingredient list as plain text, the Open Beauty
       Facts source) plus, since Dec 19, 2026, the Beauty score:
       the same gauge visual as the food Nutrition score, with
       the flagged-ingredient list under it. No ingredient list
       renders "No Score" (beautyScoreHTML's null branch), never
       a zero. */
    function renderCosmeticsResult(code, data){
      scanStatus("");
      var prod = (data && data.product) ? data.product : null;
      if (!prod) { offNotFound(); return; }
      var name = prod.product_name || prod.product_name_en || t("offName");
      var brand = prod.brands ? String(prod.brands).split(",")[0].trim() : "";
      var ing = prod.ingredients_text || prod.ingredients_text_en || "";
      var bs = beautyScoreFromIngredients(ing, prod.labels_tags, null);
      closeScanPanel();
      noteScanCompleted();
      var html = '<div class="scanmsg" style="text-align:left">' +
        '<div style="font-weight:700">💄 ' + esc(t("cosmeticsTitle")) + "</div>" +
        '<div style="font-size:1.15rem;font-weight:700;margin:6px 0 2px">' + esc(name) + "</div>" +
        (brand ? "<div>" + esc(brand) + "</div>" : "") +
        beautyScoreHTML(bs) +
        beautyFlagsHTML(bs) +
        '<h4 style="margin:10px 0 4px">' + esc(t("cosmeticsIng")) + "</h4>" +
        (String(ing).trim() ? '<p style="white-space:pre-wrap">' + esc(ing) + "</p>" : "<p>" + esc(t("offNoIng")) + "</p>") +
        /* A seeded library record is NOT in Open Beauty Facts —
           printing the OBF link for it would be a dead end, so
           those records carry their own source note instead. */
        (prod.source_note
          ? '<p class="foot">' + esc(t("srcLabel")) + " " + esc(String(prod.source_note)) + "</p>"
          : '<p class="foot">Open Beauty Facts: <a href="https://world.openbeautyfacts.org/product/' + encodeURIComponent(code) + '" rel="noopener">world.openbeautyfacts.org/product/' + esc(code) + "</a></p>") +
        "</div>";
      showScanMessage(html);
    }
    function offHandle(data){
      scanStatus("");
      var prod = (data && data.status === 1 && data.product) ? data.product : null;
      if (!prod) { showNotFoundPanel(notFoundMsg()); return; }
      var name = prod.product_name || prod.product_name_en || t("offName");
      var ing = prod.ingredients_text_en || prod.ingredients_text || "";
      if (!String(ing).trim()) {
        showScanMessage('<div class="scanmsg"><b>' + esc(name) + "</b><br>" + esc(t("offNoIng")) + "</div>");
        return;
      }
      closeScanPanel();
      var tagAllergens = allergensFromTags(offAllergenTags(prod));
      var algChecked = Array.isArray(prod.allergens_tags);
      var mergedAlg = mergeAllergenLists(allergensFromText(ing), tagAllergens);
      /* "May contain" traces are label data too: when the record
         lists a big-9 trace that the merged allergen list does not
         cover, the allergen picture is incomplete — the result renders
         the incomplete-data note. */
      var traceAllergens = allergensFromTags(prod.traces_tags);
      if (traceAllergens.some(function(a){ return mergedAlg.indexOf(a) === -1; })) algChecked = false;
      var brand = prod.brands ? String(prod.brands).split(",")[0].trim() : "";
      var ironInfo = ironFromNutriments(prod.nutriments);
      var caloriesInfo = packageFromProduct(prod, caloriesFromNutriments(prod.nutriments));
      var nutriInfo = nutriScoreFromProduct(prod);
      document.getElementById("foodText").value = ing;
      noteScanCompleted();
      recordScan(code, name, runFood(null, name, { allergens: mergedAlg, allergensChecked: algChecked, brand: brand, iron: ironInfo, calories: caloriesInfo, nutriscore: nutriInfo, sourceUrl: "https://world.openfoodfacts.org/product/" + encodeURIComponent(code) }));
      document.getElementById("foodResult").scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    /* M2 round 5 + L1 round 9: an on-device pack hit answers
       NOTHING — online or offline. The server gate is the
       only authority while online, and since round 9 there
       is no offline serving at all (see the fail-closed
       offline branch at the top of this function). */
    var packHit = null;
    /* ---- server-side scan gate (the authority) ----
       Every lookup that leaves this device goes through
       /api/luna-games?scanlookup=1: the server counts COMPLETED
       lookups per visitor (lifetime) and enforces the 3-free
       limit itself, so clearing this device's data no longer
       resets anything — the localStorage count above is only a
       UI hint now (it still gives the instant paywall when it
       already knows the allowance is spent). The server answers
       from our library
       first and otherwise runs the Open Food Facts chain,
       returning the same shapes this page already renders.
       Entitlement rides along — the redeemed promo code and the
       account session token — and both are validated SERVER-side.
       If the gate is unreachable or answers an error, the page
       If the gate is unreachable or answers an error, the page
       does NOT fall back to any device-side lookup (M2 round 3 —
       see gateUnreachable below): the gate is the only path.
       page had before the gate existed. */
    function scanGateLookup(){
      var payload = { code: code, region: startRegion };
      if (scanCat === "beauty") payload.cat = "beauty";
      /* M2 round 5: every gated lookup carries a fresh
         scanAttemptId — the server binds its reservation and
         outcome to (visitor, barcode, attempt), so a retry of
         THIS attempt can never double-count and no other
         attempt can replay it. */
      payload.scanAttemptId = "sa-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
      /* M3 round 5: send the promo code from the RAW stored
         state — a locally expired FOUNDING100 still rides
         along as a sync hint (promoState() would hide it);
         the server's answer decides whether it lives or is
         cleared. */
      var ps = promoState() || promoRaw;
      if (ps && ps.code) payload.promo = ps.code;
      /* Round 5E (L5): the gate authenticates via the session
         cookie (same-origin credentials) + CSRF header — no
         token rides in the payload. */
      var gateHeaders = { "Content-Type": "application/json" };
      if (sfCsrf) gateHeaders["X-SF-CSRF"] = sfCsrf;
      return fetch("/api/luna-games?scanlookup=1", { method: "POST", credentials: "same-origin", headers: gateHeaders, body: JSON.stringify(payload) })
        .then(function(res){ return res.json(); });
    }
    scanGateLookup().then(function(g){
      if (g && g.promoExpired) {
        /* M3: the server says this identity's promo grant has
           run its 12 months — drop the stale local copy so the
           UI stops promising unlimited scans it cannot deliver. */
        try { storeSet(PROMO_KEY, ""); } catch (e) {}
        renderPromo();
      }
      if (g && g.promoExpires) {
        /* M3 (round 4): adopt the SERVER's grant expiry into
           the stored promo state. The local copy was computed
           on this device (calendar months, device clock) and
           could promise weeks the server never granted — or
           cut short weeks it did. The server's date is the
           only one the gate honours, so it is the one stored. */
        try {
          /* M3 round 5: adopt into the RAW stored promo — for a
             locally expired sync hint promoState() is null, but
             an ACTIVE server answer must still store the
             server-returned expiry and let the lookup proceed. */
          var psNow = promoStoredRaw();
          if (psNow && psNow.code && psNow.expires !== g.promoExpires) {
            storeSet(PROMO_KEY, JSON.stringify({ code: psNow.code, expires: g.promoExpires }));
            renderPromo();
          }
        } catch (e) {}
      }
      if (g && g.limit) { showPaywall(); return; }
      if (g && g.ok && g.found && g.via === "library" && g.product) { renderLibraryProduct(code, g.product); return; }
      if (g && g.ok && g.found && g.via === "off" && g.data) { offHandle(g.data); return; }
      if (g && g.ok && g.found && g.via === "obf") {
        /* Cosmetics: either the data (Premium) or the lock. */
        if (g.premiumRequired) { showCosmeticsLocked(); return; }
        if (g.data) { renderCosmeticsResult(code, g.data); return; }
      }
      if (g && g.ok && !g.found) {
        /* The server chain answered: the barcode is genuinely not
           in the product databases. M2 round 5: an online pack
           copy may NOT override a gate miss — the honest
           not-found is the answer. (The pack serves only on
           the explicit offline path at the top.) */
        offNotFound();
        return;
      }
      gateUnreachable();
    }).catch(function(){ gateUnreachable(); });
    /* M2 (round 3): the gate is the ONLY lookup path. Round 2
       failed soft to a pre-gate legacy path (our library via
       ?sf=1, then the direct Open Food Facts / Open Beauty
       Facts chains from the device) whenever the gate errored
       or answered an unhandled shape — so any gate outage,
       error or new response shape silently disabled the free
       quota, the cosmetics gate and the library provenance
       rule at once. That path is DELETED. When the gate cannot
       answer, the only honest outcome is the couldn't-reach
       message (round 5: not even the on-device pack copy —
       that serves solely on the explicit offline path).
       Nothing else leaves the device. */
    function gateUnreachable(){
      /* M2/M3 round 5: a gate failure grants NOTHING — no pack
         copy, no promo access. The pack's offline path is the
         explicit offline branch only; while the device is
         online, a failed gate means the honest couldn't-reach
         message. */
      scanStatus("");
      showScanMessage('<div class="scanmsg">' + esc(t("offUnreachable")) + "</div>");
    }
  }
  document.getElementById("btnScan").addEventListener("click", function(){ openScanPanel(); });
  document.getElementById("btnMoreWays").addEventListener("click", function(){
    var w = document.getElementById("moreWays");
    var open = w.hidden;
    w.hidden = !open;
    document.getElementById("btnMoreWays").setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.getElementById("btnSubs").addEventListener("click", function(){
    var w = document.getElementById("subsWrap");
    var open = w.hidden;
    w.hidden = !open;
    document.getElementById("btnSubs").setAttribute("aria-expanded", open ? "true" : "false");
    if (!open) {
      /* Panel closed without signing in: forget any pending
         account-first checkout plan and its note. */
      pendingCheckoutKey = null;
      var n = document.getElementById("authNote");
      if (n) n.hidden = true;
    }
  });
  document.getElementById("btnScanClose").addEventListener("click", closeScanPanel);
  document.getElementById("btnBarcodeGo").addEventListener("click", function(){ routeScan(document.getElementById("barcodeInput").value); });
  document.getElementById("catFood").addEventListener("click", function(){ setScanCat("food"); });
  document.getElementById("catBeauty").addEventListener("click", function(){ setScanCat("beauty"); });
  document.getElementById("catFoodMain").addEventListener("click", function(){ setScanCat("food"); });
  document.getElementById("catBeautyMain").addEventListener("click", function(){ setScanCat("beauty"); });
  /* Beer / Wine is not a scan category — it opens the Find My Beer /
     Find My Wine page in a new tab and never touches scanCat, the
     gated lookups or entitlements. */
  function openBeerWine(){ window.open("/beer/", "_blank", "noopener"); }
  document.getElementById("catBeer").addEventListener("click", openBeerWine);
  document.getElementById("catBeerMain").addEventListener("click", openBeerWine);
  document.getElementById("barcodeInput").addEventListener("keydown", function(ev){ if (ev.key === "Enter") routeScan(ev.target.value); });
  function runProductSearch(){
    var query = document.getElementById("prodName").value;
    var p = findProduct(query);
    var miss = document.getElementById("prodMiss");
    var libBox = document.getElementById("libResults");
    libBox.innerHTML = "";
    if (!p) {
      /* Built-in starter list missed. Whole-library name search is an
         account feature (see the Subscription section at the bottom);
         the note shown here stays plain — no plan text in the main
         flow of the page. */
      if (!sfOnlinePremium()) {
        /* L1 round 5: name search is an ONLINE Premium
           operation — a cached Premium view whose freshness
           was never renewed by a successful sfMe (e.g. the
           last refresh failed) does not authorize it. */
        miss.textContent = t("prodMiss");
        miss.className = "prodmiss show";
        return;
      }
      miss.className = "prodmiss";
      libBox.innerHTML = '<p class="desc">' + esc(t("libSearching")) + "</p>";
      sfPost({ action: "sfSearch", q: query }).then(function(d){
        libBox.innerHTML = "";
        if (!d || !d.ok || !d.results || !d.results.length) {
          miss.textContent = t("libNone");
          miss.className = "prodmiss show";
          return;
        }
        d.results.forEach(function(r){
          var b = document.createElement("button");
          b.type = "button";
          b.innerHTML = esc(r.product.name || t("offName")) + "<span>" + esc(r.code) + "</span>";
          b.addEventListener("click", function(){
            libBox.innerHTML = "";
            /* A score-stale library record goes through the barcode
               lookup instead, which live-refreshes and backfills it. */
            if (sfHitScoreStale(r.product)) { lookupBarcode(r.code); return; }
            renderLibraryProduct(r.code, r.product);
          });
          libBox.appendChild(b);
        });
      }).catch(function(){
        libBox.innerHTML = "";
        miss.textContent = t("prodMiss");
        miss.className = "prodmiss show";
      });
      return;
    }
    miss.textContent = t("prodMiss");
    miss.className = "prodmiss";
    document.getElementById("foodText").value = p.ingredients;
    runFood(p.swap, productName(p), { sourceUrl: "https://world.openfoodfacts.org/cgi/search.pl?search_terms=" + encodeURIComponent(productName(p)) });
    document.getElementById("foodResult").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  document.getElementById("btnProdGo").addEventListener("click", runProductSearch);
  document.getElementById("prodName").addEventListener("keydown", function(ev){ if (ev.key === "Enter") runProductSearch(); });
  function runLookup(){
    var card = document.getElementById("ingCard");
    var info = lookupIngredient(document.getElementById("ingSearch").value);
    if (!info) { card.className = "ingcard"; card.innerHTML = ""; return; }
    card.innerHTML = ingredientCardHTML(info);
    card.className = "ingcard show";
    card.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  document.getElementById("btnHistClear").addEventListener("click", function(){
    saveHistory(loadHistory().filter(function(x){ return x.fav; }));
    renderHistory();
  });
  document.getElementById("btnIngLookup").addEventListener("click", runLookup);
  document.getElementById("ingSearch").addEventListener("keydown", function(ev){ if (ev.key === "Enter") runLookup(); });
  document.querySelectorAll("[data-sample]").forEach(function(b){
    b.addEventListener("click", function(){
      var key = b.getAttribute("data-sample");
      document.getElementById("foodText").value = SAMPLES[key];
      runFood(key);
    });
  });
  /* language */
  function applyLang(){
    document.querySelectorAll("[data-i18n]").forEach(function(el){ el.textContent = t(el.getAttribute("data-i18n")); });
    var lh = document.getElementById("linkHow"), lw = document.getElementById("linkWhats");
    var lq = (LANG === "en") ? "" : ("?lang=" + LANG);
    if (lh) lh.href = "how-we-check/" + lq;
    if (lw) lw.href = "whats-in-your-food/" + lq;
    document.querySelectorAll("[data-i18n-ph]").forEach(function(el){ el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph"))); });
    renderHistory();
    renderAcct(); renderTiers(); renderPackStatus(); renderPromo();
    if (lastFood) runFood(lastFood.sampleKey, lastFood.foodName, lastFood.extra);
  }
  /* Password reset Pass 2 item 12B: the chosen language is
     persisted (sfLangV1 — the same key the reset page reads)
     and restored on load, so the choice survives reloads and
     reaches /safe-check/reset/ even when the emailed link
     carries no #lang= of its own. */
  document.getElementById("lang").addEventListener("change", function(ev){ LANG = ev.target.value; storeSet("sfLangV1", LANG); applyLang(); });
  (function(){
    var saved = storeGet("sfLangV1");
    /* Own-property check only (Marcus Pass 3 hardening note):
       a naive I18N[saved] lookup would match inherited
       Object.prototype members (e.g. "toString") if sfLangV1
       were ever poisoned. I18N's own keys are exactly the
       supported locales, so this is also the validation. */
    if (saved && Object.prototype.hasOwnProperty.call(I18N, saved) && saved !== LANG) {
      LANG = saved;
      var sel = document.getElementById("lang");
      if (sel) sel.value = saved;
      applyLang();
    }
  })();
  /* init — ALWAYS open at the very top (Tom's bug report Nov 28, 2026:
     the page opened scrolled down because the
     browser restored his earlier scroll position and nothing forced
     it back). Manual scroll restoration + a forced scroll-to-top at
     init and once more when the page has fully loaded (the logo
     image landing late can shift layout after init). In-page anchor
     taps after load are unaffected — this runs only on page open. */
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
  function scrollToTop(){ try { window.scrollTo(0, 0); } catch (e) {} }
  applyTheme(theme);
  renderHistory();
  renderAcct();
  renderTiers();
  renderPackStatus();
  renderPromo();
  renderCatChoice();
  captureRef();
  sfBootstrapSession();
  /* L1 round 9: any pack stored by an earlier version is
     purged at load (renderPackStatus is the retirement
     point) — it can never serve again. */
  handleStripeReturn();
  /* Offline shell: cache this page so the app itself opens with no
     internet (product data is online-only since round 9). */
  if (typeof navigator !== "undefined" && "serviceWorker" in navigator && location.protocol === "https:") {
    try { navigator.serviceWorker.register("sw.js").catch(function(){}); } catch (e) {}
  }
  scrollToTop();
  if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("load", scrollToTop);
}
