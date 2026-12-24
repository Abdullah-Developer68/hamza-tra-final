/**
 * Starter ingredient knowledge base, loaded into the database by `npm run db:seed`.
 * Written from general cosmetic-science knowledge for a student MVP: have it reviewed by a
 * qualified skincare professional before relying on it with real users.
 */
import type { IngredientInfo } from '../../shared/types';

type Extra = Partial<Pick<IngredientInfo, 'groups' | 'irritancy' | 'mayClog' | 'cautionFor' | 'helps'>>;

const make = (name: string, aliases: string[], role: string, description: string, extra: Extra = {}): IngredientInfo => ({
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  name, aliases, role, description,
  groups: [], irritancy: 0, mayClog: false, cautionFor: [], helps: [],
  ...extra,
});

/** Several ingredients that share a role and an explanation. */
const family = (names: (string | [string, ...string[]])[], role: string, description: string, extra: Extra = {}) =>
  names.map((n) => (typeof n === 'string' ? make(n, [], role, description, extra) : make(n[0], n.slice(1), role, description, extra)));

export const INGREDIENTS: IngredientInfo[] = [
  // Water and humectants
  make('Water', ['Aqua', 'Eau', 'Purified water', 'Aqua purificata', 'Agua', 'Acqua', 'Wasser'], 'Base', 'The liquid most products are built on.'),
  make('Glycerin', ['Glycerine', 'Glycerol', 'Glicerina', 'Vegetable glycerin'], 'Humectant', 'Draws water into the outer skin layer. One of the best-studied and best-tolerated moisturizers.', { helps: ['dryness', 'barrier'] }),
  make('Hyaluronic Acid', ['Sodium hyaluronate', 'Hydrolyzed hyaluronic acid', 'Hydrolyzed sodium hyaluronate', 'Sodium hyaluronate crosspolymer', 'Hyaluronate de sodium', 'Sodium acetylated hyaluronate', 'Acide hyaluronique'], 'Humectant', 'Holds water at the skin surface so skin feels plumper and less tight.', { helps: ['dryness', 'aging'] }),
  make('Panthenol', ['D-panthenol', 'Dexpanthenol', 'Provitamin B5', 'Pantenol'], 'Soothing humectant', 'Provitamin B5. Hydrates and helps calm irritated skin.', { helps: ['dryness', 'redness', 'barrier'] }),
  make('Urea', ['Uree', 'Carbamide'], 'Humectant', 'Part of skin’s own moisture system. Softens rough skin; higher strengths can sting broken skin.', { irritancy: 1, helps: ['dryness', 'texture'] }),
  make('Sorbitol', [], 'Humectant', 'A sugar alcohol that helps skin hold on to water.', { helps: ['dryness'] }),
  make('Betaine', ['Trimethylglycine'], 'Humectant', 'A gentle, sugar-beet derived hydrator. Not the same as cocamidopropyl betaine.', { helps: ['dryness'] }),
  make('Trehalose', [], 'Humectant', 'A sugar that helps skin hold water.', { helps: ['dryness'] }),
  make('Sodium PCA', ['PCA', 'Sodium lactate', 'Hydroxyethyl urea'], 'Humectant', 'Similar to substances skin makes to keep itself hydrated.', { helps: ['dryness'] }),
  make('Ectoin', [], 'Soothing humectant', 'A protective molecule that supports hydration and calms stressed skin.', { helps: ['dryness', 'redness', 'barrier'] }),
  make('Propanediol', ['1,3-propanediol', 'Methylpropanediol'], 'Humectant and solvent', 'Helps other ingredients dissolve and adds light hydration. Different from propylene glycol.'),
  make('Propylene Glycol', ['Propylene glycol'], 'Humectant and solvent', 'Improves texture and absorption. A known irritant or allergen for a minority of people.', { groups: ['propylene_glycol'], irritancy: 1 }),
  make('Butylene Glycol', ['1,3-butylene glycol'], 'Humectant and solvent', 'Gives a light texture and helps skin hold water.'),
  make('Pentylene Glycol', ['1,2-pentanediol'], 'Humectant', 'Hydrates and helps preserve the formula.'),
  ...family(['Dipropylene Glycol', 'Hexylene Glycol'], 'Solvent', 'Helps other ingredients dissolve and spread evenly.'),
  ...family(['Xylitol', 'Mannitol', 'Rhamnose', 'Glucose', 'Fructose', 'Mannose', 'Maltodextrin', ['Fructooligosaccharides', 'Fructooligosaccharide'], ['Saccharide Isomerate']], 'Sugar', 'A sugar used for light hydration or to support the formula.'),
  ...family(['Serine', 'Glycine', 'Alanine', 'Proline', 'Arginine', 'Histidine', 'Valine', 'Isoleucine', 'Threonine', 'Phenylalanine', ['Aspartic Acid']], 'Amino acid', 'A building block of protein and part of skin’s natural moisture system.', { helps: ['dryness'] }),

  // Barrier lipids
  make('Ceramides', ['Ceramide NP', 'Ceramide AP', 'Ceramide EOP', 'Ceramide NS', 'Ceramide AS', 'Ceramide NG', 'Ceramide 1', 'Ceramide 2', 'Ceramide 3', 'Ceramide 6-II', 'Ceramide 6 II'], 'Barrier lipid', 'Fats that naturally sit between skin cells. Help repair and maintain the skin barrier.', { helps: ['barrier', 'dryness', 'redness'] }),
  make('Cholesterol', ['Cholesterine'], 'Barrier lipid', 'A natural skin fat that works alongside ceramides.', { helps: ['barrier', 'dryness'] }),
  make('Phytosphingosine', [], 'Barrier lipid', 'A building block of ceramides with mild skin-calming properties.', { helps: ['barrier', 'acne'] }),
  make('Squalane', ['Squalene'], 'Emollient', 'A light oil similar to one in human sebum. Softens without feeling heavy.', { helps: ['dryness', 'barrier'] }),
  make('Lecithin', ['Hydrogenated lecithin', 'Phospholipids'], 'Emollient and emulsifier', 'A fat that softens skin and blends oil with water. Often sourced from soy, so check with the brand if you react to soy.', { helps: ['barrier'] }),

  // Actives
  make('Niacinamide', ['Nicotinamide', 'Vitamin B3'], 'Active, vitamin B3', 'Supports the barrier, evens tone and helps regulate oil. High strengths can flush some people.', { helps: ['acne', 'redness', 'dark_spots', 'oiliness', 'dullness', 'barrier', 'aging'] }),
  make('Salicylic Acid', ['Beta hydroxy acid', 'BHA', 'Acide salicylique'], 'Exfoliant (BHA)', 'Oil-soluble exfoliant that clears inside pores. Can dry or sting. Avoid with aspirin allergy.', { groups: ['salicylates'], irritancy: 2, cautionFor: ['dry', 'sensitive'], helps: ['acne', 'oiliness', 'texture'] }),
  make('Capryloyl Salicylic Acid', ['Lipohydroxy acid', 'LHA'], 'Exfoliant (LHA)', 'A slower, gentler relative of salicylic acid.', { groups: ['salicylates'], irritancy: 1, helps: ['acne', 'texture'] }),
  make('Glycolic Acid', ['Acide glycolique'], 'Exfoliant (AHA)', 'Loosens dead surface cells for smoother, brighter skin. Can sting and raises sun sensitivity, so wear sunscreen.', { irritancy: 3, cautionFor: ['sensitive'], helps: ['dullness', 'texture', 'dark_spots', 'aging'] }),
  make('Lactic Acid', ['Acide lactique'], 'Exfoliant (AHA)', 'A milder AHA that also hydrates. In small amounts it only adjusts pH.', { irritancy: 1, cautionFor: ['sensitive'], helps: ['dullness', 'texture', 'dryness'] }),
  make('Mandelic Acid', [], 'Exfoliant (AHA)', 'A large, slow-absorbing AHA that is usually gentler.', { irritancy: 1, helps: ['texture', 'acne', 'dark_spots'] }),
  make('Gluconolactone', ['Lactobionic acid'], 'Exfoliant (PHA)', 'A gentle exfoliating acid that also hydrates.', { helps: ['texture', 'dryness'] }),
  make('Azelaic Acid', ['Potassium azeloyl diglycinate'], 'Active', 'Calms redness, helps with breakouts and fades marks. Can tingle at first.', { irritancy: 1, helps: ['acne', 'redness', 'dark_spots'] }),
  make('Benzoyl Peroxide', [], 'Active', 'Kills acne-causing bacteria. Drying, and bleaches fabric.', { irritancy: 3, cautionFor: ['dry', 'sensitive'], helps: ['acne'] }),
  make('Retinol', ['Vitamin A'], 'Active, retinoid', 'Speeds up skin renewal. Often causes dryness at first. Avoid in pregnancy and use sunscreen.', { groups: ['retinoids'], irritancy: 3, cautionFor: ['sensitive'], helps: ['aging', 'acne', 'texture', 'dark_spots'] }),
  make('Retinal', ['Retinaldehyde'], 'Active, retinoid', 'A stronger relative of retinol. Avoid in pregnancy and use sunscreen.', { groups: ['retinoids'], irritancy: 3, cautionFor: ['sensitive'], helps: ['aging', 'acne', 'texture'] }),
  make('Retinyl Palmitate', ['Retinyl acetate', 'Retinyl propionate'], 'Retinoid ester', 'A mild form of vitamin A. Usually avoided in pregnancy.', { groups: ['retinoids'], irritancy: 1, helps: ['aging'] }),
  make('Hydroxypinacolone Retinoate', ['Granactive retinoid'], 'Active, retinoid', 'A newer retinoid that tends to be gentler than retinol. Avoid in pregnancy.', { groups: ['retinoids'], irritancy: 1, helps: ['aging', 'texture'] }),
  make('Bakuchiol', [], 'Active', 'A plant compound used as a gentler alternative to retinol.', { helps: ['aging', 'acne'] }),
  make('Vitamin C (Ascorbic Acid)', ['Ascorbic acid', 'L-ascorbic acid', 'Vitamin C'], 'Antioxidant active', 'Brightens and protects against daily damage. Strong, acidic formulas can sting.', { irritancy: 2, helps: ['dark_spots', 'dullness', 'aging'] }),
  make('Vitamin C derivative', ['Ascorbyl glucoside', 'Sodium ascorbyl phosphate', 'Magnesium ascorbyl phosphate', '3-O-ethyl ascorbic acid', 'Ascorbyl tetraisopalmitate', 'Tetrahexyldecyl ascorbate'], 'Antioxidant active', 'A more stable, gentler form of vitamin C.', { helps: ['dark_spots', 'dullness'] }),
  make('Ascorbyl Palmitate', [], 'Antioxidant', 'Oil-soluble vitamin C, mostly used to keep the formula fresh.'),
  make('Alpha-Arbutin', ['Arbutin'], 'Active', 'Slows excess pigment to help fade dark spots.', { helps: ['dark_spots'] }),
  make('Tranexamic Acid', [], 'Active', 'Helps fade stubborn discoloration.', { helps: ['dark_spots', 'redness'] }),
  make('Kojic Acid', ['Kojic acid dipalmitate'], 'Active', 'Fades dark spots. Can irritate or cause allergy in some people.', { irritancy: 2, helps: ['dark_spots'] }),
  make('Zinc PCA', ['Zinc gluconate', 'Zinc sulfate', 'Zinc citrate'], 'Active mineral', 'Helps control oil and calm breakouts.', { helps: ['oiliness', 'acne'] }),
  make('Peptides', ['Palmitoyl tripeptide-1', 'Palmitoyl tetrapeptide-7', 'Palmitoyl pentapeptide-4', 'Acetyl hexapeptide-8', 'Copper tripeptide-1', 'Palmitoyl tripeptide-38', 'Palmitoyl tripeptide-5'], 'Active', 'Short protein fragments used to support firmer-looking skin.', { helps: ['aging'] }),
  make('Adenosine', [], 'Active', 'A soothing ingredient used in anti-wrinkle products.', { helps: ['aging', 'redness'] }),
  make('Caffeine', [], 'Active', 'Used to reduce the look of puffiness.'),
  make('Ferulic Acid', ['Resveratrol', 'Ubiquinone', 'Coenzyme Q10'], 'Antioxidant', 'Helps protect skin and stabilizes other antioxidants.', { helps: ['aging', 'dullness'] }),

  // Soothing
  make('Allantoin', [], 'Soothing', 'Calms and softens skin. Very well tolerated.', { helps: ['redness', 'barrier'] }),
  make('Bisabolol', ['Alpha-bisabolol'], 'Soothing', 'The calming part of chamomile. Rarely, people allergic to daisies react to it.', { helps: ['redness'] }),
  make('Centella Asiatica Extract', ['Centella asiatica', 'Centella asiatica leaf extract', 'Madecassoside', 'Asiaticoside', 'Madecassic acid', 'Asiatic acid', 'Cica'], 'Soothing', 'Known as cica. Calms redness and supports repair.', { helps: ['redness', 'barrier'] }),
  make('Aloe Vera', ['Aloe barbadensis leaf juice', 'Aloe barbadensis leaf extract', 'Aloe barbadensis leaf juice powder', 'Aloe barbadensis'], 'Soothing', 'Cools and lightly hydrates.', { helps: ['redness', 'dryness'] }),
  make('Licorice Root Extract', ['Glycyrrhiza glabra root extract', 'Dipotassium glycyrrhizate', 'Glycyrrhetinic acid', 'Licochalcone A', 'Glycyrrhiza inflata root extract'], 'Soothing', 'Calms redness and helps even out tone.', { helps: ['redness', 'dark_spots'] }),
  make('Green Tea Extract', ['Camellia sinensis leaf extract', 'Camellia sinensis extract'], 'Antioxidant', 'Protects and calms skin.', { helps: ['redness', 'oiliness', 'aging'] }),
  make('Oat', ['Avena sativa kernel extract', 'Avena sativa kernel flour', 'Avena sativa kernel oil', 'Colloidal oatmeal', 'Avena sativa'], 'Soothing', 'Relieves itching and supports dry, reactive skin.', { groups: ['gluten'], helps: ['redness', 'dryness', 'barrier'] }),
  make('Ginkgo Biloba Extract', ['Ginkgo biloba leaf extract'], 'Plant extract', 'A plant antioxidant.'),
  make('Cucumber Extract', ['Cucumis sativus fruit extract', 'Cucumis sativus'], 'Plant extract', 'Refreshing and lightly soothing.'),
  make('Chamomile Extract', ['Chamomilla recutita flower extract', 'Chamomilla recutita', 'Anthemis nobilis flower extract'], 'Soothing plant extract', 'Calming for most people. Those allergic to daisies may react.', { irritancy: 1, helps: ['redness'] }),
  make('Tocopherol', ['Vitamin E', 'Mixed tocopherols'], 'Antioxidant', 'Vitamin E. Protects both the skin and the formula.', { helps: ['aging'] }),
  make('Tocopheryl Acetate', ['Acetate de tocopheryle', 'Vitamin E acetate'], 'Antioxidant', 'A stable form of vitamin E that conditions skin.', { helps: ['dryness'] }),

  // Emollients, oils, waxes
  make('Dimethicone', ['Dimethiconol', 'Dimethicone crosspolymer', 'Cyclopentasiloxane', 'Cyclohexasiloxane', 'Polysilicone-11', 'Trimethylsiloxysilicate'], 'Silicone', 'Smooths and seals in moisture without clogging. Well tolerated.', { helps: ['barrier'] }),
  make('Petrolatum', ['Vaseline', 'White petrolatum'], 'Occlusive', 'The most effective ingredient for stopping water loss. Feels greasy but is very unlikely to irritate.', { helps: ['dryness', 'barrier'] }),
  make('Mineral Oil', ['Paraffinum liquidum', 'Liquid paraffin'], 'Occlusive', 'Seals in moisture. Cosmetic grades are refined and well tolerated.', { helps: ['dryness'] }),
  ...family([['Paraffin'], ['Microcrystalline Wax', 'Cera microcristallina', 'Microcristallina cera'], 'Synthetic Wax', ['Carnauba Wax', 'Copernicia cerifera cera'], ['Candelilla Wax', 'Euphorbia cerifera cera'], 'Ozokerite', 'Ceresin'], 'Wax', 'Gives thickness and helps seal in moisture.'),
  make('Caprylic/Capric Triglyceride', ['Caprylic capric triglyceride', 'Triglyceride caprylique/caprique'], 'Emollient', 'A light, easily spread oil usually made from coconut or palm. Generally well tolerated.', { helps: ['dryness'] }),
  make('Cetearyl Alcohol', ['Cetyl alcohol', 'Stearyl alcohol', 'Behenyl alcohol', 'Myristyl alcohol', 'Alcool cetearylique', 'Alcool cetylique', 'Arachidyl alcohol', 'Cetostearyl alcohol'], 'Fatty alcohol', 'A waxy, moisturizing alcohol. Not drying, unlike alcohol denat.'),
  ...family([['Isopropyl Palmitate'], ['Isopropyl Myristate']], 'Emollient', 'Makes creams spread smoothly. Traditionally considered more likely to clog pores.', { mayClog: true }),
  make('Coconut Oil', ['Cocos nucifera oil', 'Cocos nucifera', 'Hydrogenated coconut oil'], 'Plant oil', 'Rich and softening, but heavy for breakout-prone skin.', { groups: ['coconut'], mayClog: true, helps: ['dryness'] }),
  make('Shea Butter', ['Butyrospermum parkii butter', 'Butyrospermum parkii', 'Butyrospermum parkii oil', 'Beurre de karite'], 'Plant butter', 'Rich and nourishing. Comes from a tree nut, though reactions on skin are rare.', { groups: ['nuts'], helps: ['dryness', 'barrier'] }),
  make('Cocoa Butter', ['Theobroma cacao seed butter', 'Theobroma cacao butter'], 'Plant butter', 'Very rich. May be heavy for breakout-prone skin.', { mayClog: true, helps: ['dryness'] }),
  make('Sweet Almond Oil', ['Prunus amygdalus dulcis oil', 'Prunus amygdalus dulcis'], 'Plant oil', 'Softens dry skin. Avoid if you react to tree nuts.', { groups: ['nuts'], helps: ['dryness'] }),
  make('Macadamia Oil', ['Macadamia ternifolia seed oil', 'Macadamia integrifolia seed oil'], 'Plant oil', 'Softens dry skin. Avoid if you react to tree nuts.', { groups: ['nuts'], helps: ['dryness'] }),
  make('Argan Oil', ['Argania spinosa kernel oil'], 'Plant oil', 'Rich in fatty acids that soften skin.', { groups: ['nuts'], helps: ['dryness'] }),
  make('Jojoba Oil', ['Simmondsia chinensis seed oil', 'Simmondsia chinensis oil', 'Jojoba esters'], 'Plant oil', 'A liquid wax close to skin’s own oil. Rarely feels heavy.', { helps: ['dryness'] }),
  make('Sunflower Oil', ['Helianthus annuus seed oil', 'Helianthus annuus', 'Sunflower seed oil', 'Helianthus annuus hybrid oil'], 'Plant oil', 'High in linoleic acid, which supports the barrier.', { helps: ['barrier', 'dryness'] }),
  make('Avocado Oil', ['Persea gratissima oil', 'Persea gratissima'], 'Plant oil', 'A rich, nourishing oil.', { helps: ['dryness'] }),
  make('Soybean Oil', ['Glycine soja oil', 'Glycine soja', 'Soybean glycine soja oil'], 'Plant oil', 'Softens skin and is rich in linoleic acid.', { groups: ['soy'], helps: ['dryness'] }),
  make('Olive Oil', ['Olea europaea fruit oil', 'Olea europaea'], 'Plant oil', 'Rich in oleic acid, which can disturb a weak barrier.', { mayClog: true, cautionFor: ['sensitive'] }),
  make('Rosehip Oil', ['Rosa canina fruit oil', 'Rosa canina seed oil', 'Rosa moschata seed oil'], 'Plant oil', 'A light oil with fatty acids that support tone and texture.', { helps: ['dryness', 'dark_spots'] }),
  make('Castor Oil', ['Ricinus communis seed oil', 'Ricinus communis'], 'Plant oil', 'A thick oil that adds shine and slip.'),
  make('Lanolin', ['Lanolin alcohol', 'Lanolin alcohol eucerit', 'Lanolin oil', 'Hydrogenated lanolin'], 'Emollient', 'Wool wax. Excellent for very dry skin, but a known allergen for some.', { groups: ['lanolin'], irritancy: 1, helps: ['dryness', 'barrier'] }),
  make('Beeswax', ['Cera alba', 'Cire d abeille', 'Cera flava'], 'Wax', 'Thickens and protects. Avoid with a bee product allergy.', { groups: ['bee'] }),
  make('Honey', ['Mel', 'Honey extract', 'Propolis extract', 'Propolis cera'], 'Humectant', 'Hydrates and soothes. Avoid with a bee product allergy.', { groups: ['bee'], irritancy: 1, helps: ['dryness'] }),
  ...family([
    'Octyldodecanol', 'Isohexadecane', 'Dicaprylyl Ether', 'Dicaprylyl Carbonate', 'Decyl Oleate', 'C12-15 Alkyl Benzoate',
    'Cetearyl Isononanoate', 'Isononyl Isononanoate', 'Coco-Caprylate/Caprate', 'Cetyl Palmitate', 'Cetyl Esters', 'Diisopropyl Sebacate',
    'Diisopropyl Adipate', 'Ethylhexyl Palmitate', 'Ethylhexyl Stearate', 'Isodecyl Neopentanoate', 'Hydrogenated Polyisobutene',
    'PPG-15 Stearyl Ether', 'Triethyl Citrate', 'Hexyldecyl Laurate', 'Polyglyceryl-3 Diisostearate', 'C15-19 Alkane',
    ['C13-14 Isoparaffin', 'C13-15 alkane'], 'Hydrogenated Coco-Glycerides', 'Hydrogenated Vegetable Oil', 'Dimethyl Isosorbide', 'Propylheptyl Caprylate',
  ], 'Emollient', 'Softens skin and helps the product spread. Generally well tolerated.'),
  make('Myristyl Myristate', ['Isopropyl isostearate', 'Butyl stearate'], 'Emollient', 'Gives a rich, velvety feel. Can be heavy on breakout-prone skin.', { mayClog: true }),
  make('Fatty acids', ['Stearic acid', 'Palmitic acid', 'Myristic acid', 'Arachidic acid', 'Oleic acid', 'Lauric acid', 'Coconut acid', 'Linoleic acid', 'Linolenic acid'], 'Fatty acid', 'Naturally found in skin. Used to thicken creams and cleanse.'),

  // Emulsifiers and texture
  ...family([
    ['Glyceryl Stearate', 'Glyceryl stearate SE', 'Glyceryl stearate citrate'], 'PEG-100 Stearate', 'PEG-40 Stearate', 'PEG-30 Stearate', 'Ceteareth-20', 'Steareth-21', 'Steareth-2', 'Steareth-20',
    'Isoceteth-20', 'PPG-5-Ceteth-20', 'Polysorbate 20', 'Polysorbate 60', 'Polysorbate 80', 'Sorbitan Stearate', 'Sorbitan Isostearate', 'Sorbitan Olivate', 'Cetearyl Olivate',
    'Cetearyl Glucoside', 'Potassium Cetyl Phosphate', 'Sodium Lauroyl Lactylate', 'Sodium Stearoyl Glutamate', 'Behentrimonium Methosulfate', 'Sodium Cetearyl Sulfate', 'Glyceryl Oleate',
    ['PEG-6 Caprylic/Capric Glycerides'], 'PEG-7 Glyceryl Cocoate', 'PEG-150 Pentaerythrityl Tetrastearate', 'PEG-120 Methyl Glucose Dioleate', 'PEG-20 Methyl Glucose Sesquistearate',
    'PEG-90 Glyceryl Isostearate', 'PEG-150 Distearate', 'PEG-40 Hydrogenated Castor Oil', 'PEG-60 Hydrogenated Castor Oil', 'PEG-40 Sorbitan Perisostearate', 'PEG-200 Hydrogenated Glyceryl Palmate', 'Hydrogenated Palm Glycerides Citrate',
    'Laureth-2', 'Laureth-4', 'Laureth-7', 'Trideceth-6', 'Poloxamer 184', 'Sucrose Stearate', 'Glycol Distearate', 'Stearamidopropyl Dimethylamine', 'PEG-55 Propylene Glycol Oleate',
    ['Magnesium Stearate', 'Aluminum stearates', 'Zinc stearate'],
  ], 'Emulsifier', 'Keeps oil and water blended so the product stays smooth.'),
  ...family([
    'Xanthan Gum', 'Carbomer', ['Acrylates/C10-30 Alkyl Acrylate Crosspolymer'], 'Sodium Polyacrylate', ['Acrylates Copolymer', 'Styrene/acrylates copolymer'], 'Hydroxyethylcellulose', 'Cellulose Gum', 'Gellan Gum',
    ['Acacia Senegal Gum'], ['Hydroxypropyl Starch Phosphate', 'Aluminum starch octenylsuccinate', 'Zea mays starch', 'Tapioca starch'], 'Polyacrylate Crosspolymer-6', ['Hydroxyethyl Acrylate/Sodium Acryloyldimethyl Taurate Copolymer'],
    'Polyacrylamide', ['C12-22 Alkyl Acrylate/Hydroxyethylacrylate Copolymer'], ['Ammonium Acryloyldimethyltaurate/VP Copolymer'], 'Ammonium Polyacryloyldimethyl Taurate', 'Algin',
    ['Hydroxypropyl Guar Hydroxypropyltrimonium Chloride', 'Guar hydroxypropyltrimonium chloride'], ['Polyquaternium-10', 'Polyquaternium-7', 'Polyquaternium-39', 'Polyquaternium-53', 'Polyquaternium-37'],
  ], 'Texture agent', 'Thickens or stabilizes the formula. Sits on the surface and rarely causes reactions.'),
  ...family([['Silica', 'Silica silylate', 'Silica dimethyl silylate'], ['Talc'], ['Mica', 'Iron oxides', 'CI 77491', 'CI 77492', 'CI 77499', 'CI 77891'], ['Kaolin', 'Bentonite']], 'Mineral powder', 'Absorbs oil or adds texture and color.'),
  make('Colorants', ['CI 42090', 'CI 15985', 'CI 19140', 'CI 17200', 'CI 14700', 'CI 16035', 'CI 47005', 'CI 60730', 'Caramel'], 'Colorant', 'Adds color to the product. No benefit for skin.'),

  // pH, chelators, salts
  ...family([['Citric Acid', 'Acide citrique'], 'Sodium Citrate', ['Sodium Hydroxide', 'Potassium hydroxide'], 'Triethanolamine', 'Tromethamine', ['Potassium Phosphate', 'Dipotassium phosphate', 'Disodium phosphate', 'Sodium phosphate'], 'Tartaric Acid', 'Aminomethyl Propanol'], 'pH adjuster', 'Used in small amounts to bring the product to a skin-friendly pH.'),
  ...family([['Disodium EDTA', 'Tetrasodium EDTA', 'Trisodium EDTA', 'EDTA disodique'], ['Trisodium Ethylenediamine Disuccinate'], 'Sodium Phytate'], 'Stabilizer', 'Binds metals in the water so the product stays stable.'),
  ...family([['Sodium Chloride', 'Sel'], ['Magnesium Sulfate', 'Sodium sulfate', 'Copper sulfate', 'Magnesium chloride', 'Calcium chloride', 'Calcium gluconate', 'Sodium acetate', 'Sodium isethionate']], 'Mineral salt', 'Adjusts the thickness or stability of the formula.'),
  make('BHT', ['Pentaerythrityl tetra-di-t-butyl hydroxyhydrocinnamate', 'Dilauryl thiodipropionate'], 'Stabilizer', 'An antioxidant that stops oils going off. Used at very low levels.'),
  make('Pantolactone', [], 'Humectant', 'Related to provitamin B5. Hydrates skin.'),
  ...family([['Triethoxycaprylylsilane'], ['Aluminum Hydroxide', 'Alumina']], 'Coating agent', 'Coats mineral pigments so they spread evenly.'),

  // Preservatives
  make('Phenoxyethanol', ['Phenoxyethanol phenoxyethanol'], 'Preservative', 'A widely used preservative that is well tolerated by most people.', { irritancy: 1 }),
  make('Ethylhexylglycerin', [], 'Preservative booster', 'Helps preservatives work better and conditions skin.'),
  make('Caprylyl Glycol', ['1,2-hexanediol'], 'Preservative booster', 'Hydrates lightly and helps keep the product fresh.'),
  make('Chlorphenesin', [], 'Preservative', 'Protects against bacteria and mold.', { irritancy: 1 }),
  ...family([['Sodium Benzoate', 'Benzoic acid'], ['Potassium Sorbate', 'Sorbic acid'], ['Dehydroacetic Acid', 'Sodium dehydroacetate'], ['Hydroxyacetophenone'], ['p-Anisic Acid', 'Sodium anisate'], ['Capryloyl Glycine']], 'Preservative', 'Keeps the product free of bacteria and mold. Usually well tolerated.'),
  make('Benzyl Alcohol', ['Alcool benzylique'], 'Preservative and scent', 'Preserves and lightly scents. Listed in the EU as a possible fragrance allergen.', { groups: ['fragrance'], irritancy: 1 }),
  make('Parabens', ['Methylparaben', 'Propylparaben', 'Ethylparaben', 'Butylparaben', 'Isobutylparaben', 'Sodium methylparaben'], 'Preservative', 'Effective preservatives that rarely cause skin allergy. Some people choose to avoid them.', { groups: ['parabens'] }),
  make('Methylisothiazolinone', ['Methylchloroisothiazolinone', 'MI', 'MCI', 'Benzisothiazolinone', 'Octylisothiazolinone'], 'Preservative', 'A frequent cause of allergic contact dermatitis. Banned in EU leave-on products.', { groups: ['isothiazolinones'], irritancy: 3, cautionFor: ['sensitive'] }),
  make('Formaldehyde releaser', ['DMDM hydantoin', 'Imidazolidinyl urea', 'Diazolidinyl urea', 'Quaternium-15', 'Bronopol', '2-bromo-2-nitropropane-1,3-diol', 'Sodium hydroxymethylglycinate'], 'Preservative', 'Slowly releases tiny amounts of formaldehyde, a known allergen.', { groups: ['formaldehyde'], irritancy: 3, cautionFor: ['sensitive'] }),
  make('Methyldibromo Glutaronitrile', ['Iodopropynyl butylcarbamate'], 'Preservative', 'A preservative associated with contact allergy in some people.', { irritancy: 2 }),
  make('Cetrimonium Bromide', ['Myrtrimonium bromide', 'Cetrimonium chloride', 'Benzalkonium chloride'], 'Antimicrobial', 'Kills microbes and conditions. Can irritate reactive skin.', { irritancy: 1 }),

  // Cleansing agents
  make('Sodium Lauryl Sulfate', ['SLS', 'Ammonium lauryl sulfate', 'Sodium coco-sulfate', 'TEA-lauryl sulfate'], 'Strong cleanser', 'Foams well but strips natural oils and is a well-known irritant.', { groups: ['sulfates'], irritancy: 3, cautionFor: ['dry', 'sensitive'] }),
  make('Sodium Laureth Sulfate', ['SLES', 'Ammonium laureth sulfate', 'Sodium myreth sulfate'], 'Cleanser', 'Foaming cleanser, milder than SLS but can still be drying.', { groups: ['sulfates'], irritancy: 2, cautionFor: ['dry', 'sensitive'] }),
  make('Sodium C14-16 Olefin Sulfonate', [], 'Cleanser', 'Strong foaming cleanser that can feel drying. Not a sulfate.', { irritancy: 2, cautionFor: ['dry', 'sensitive'] }),
  make('Cocamidopropyl Betaine', ['CAPB'], 'Mild cleanser', 'Softens the foam of other cleansers. Impurities cause allergy in a small number of people.', { groups: ['betaine', 'coconut'], irritancy: 1 }),
  make('Coco-Betaine', [], 'Mild cleanser', 'A mild foaming cleanser made from coconut.', { groups: ['coconut'], irritancy: 1 }),
  make('Gentle cleansing agents', ['Coco-glucoside', 'Decyl glucoside', 'Lauryl glucoside', 'Caprylyl/capryl glucoside', 'Sodium cocoyl isethionate', 'Sodium methyl cocoyl taurate', 'Sodium lauroyl sarcosinate', 'Cocamidopropyl hydroxysultaine', 'Sodium cocoamphoacetate', 'Disodium cocoamphodiacetate', 'Sodium cocoyl glutamate', 'Disodium cocoyl glutamate', 'Sodium cocoyl glycinate', 'Sodium lauroyl methyl isethionate'], 'Mild cleanser', 'Lifts away dirt and oil while being kinder to the skin barrier than sulfates.'),
  make('Cocamide MEA', ['Cocamide DEA', 'Cocamide MIPA'], 'Foam booster', 'Thickens and boosts foam. Can irritate some people.', { irritancy: 1 }),
  make('Soap', ['Sodium palmate', 'Sodium cocoate', 'Sodium tallowate', 'Sodium palm kernelate', 'Potassium stearate', 'Potassium myristate', 'Potassium laurate'], 'Soap cleanser', 'Traditional soap. Its high pH can leave skin tight.', { irritancy: 2, cautionFor: ['dry', 'sensitive'] }),

  // Alcohols and astringents
  make('Alcohol Denat.', ['Alcohol denat', 'Alcohol', 'Ethanol', 'SD alcohol 40-B', 'SD alcohol 40', 'Denatured alcohol', 'Alcool', 'Alcool denat', 'Isopropyl alcohol'], 'Solvent', 'Makes products dry quickly and feel light. In large amounts it can dry and sting.', { groups: ['alcohol'], irritancy: 2, cautionFor: ['dry', 'sensitive'] }),
  make('Witch Hazel', ['Hamamelis virginiana water', 'Hamamelis virginiana leaf extract', 'Hamamelis virginiana'], 'Astringent', 'Tightens and reduces oil. Can be drying.', { irritancy: 2, cautionFor: ['dry', 'sensitive'], helps: ['oiliness'] }),
  make('Menthol', ['Menthyl lactate', 'Camphor'], 'Cooling agent', 'Creates a cooling feel that can sting or irritate.', { irritancy: 2, cautionFor: ['sensitive'] }),

  // Fragrance
  make('Fragrance', ['Parfum', 'Perfume', 'Aroma', 'Profumo', 'Perfum'], 'Fragrance', 'A blend of scent ingredients that brands need not list in full. One of the most common causes of skin allergy.', { groups: ['fragrance'], irritancy: 2, cautionFor: ['sensitive'] }),
  ...family([
    'Linalool', ['Limonene', 'D-limonene'], 'Citronellol', 'Geraniol', 'Citral', 'Eugenol', 'Coumarin', 'Farnesol', 'Hydroxycitronellal', ['Cinnamyl Alcohol', 'Cinnamal'], 'Benzyl Benzoate',
    ['Alpha-Isomethyl Ionone', 'Alpha-isomethyl lonone'], ['Hexyl Cinnamal', 'Amyl cinnamal'], ['Linalyl Acetate', 'Terpineol', 'Heliotropine'],
  ], 'Fragrance allergen', 'A scent component that EU labels must name because it can trigger allergy.', { groups: ['fragrance'], irritancy: 2 }),
  make('Benzyl Salicylate', [], 'Fragrance allergen', 'A scent component that EU labels must name because it can trigger allergy.', { groups: ['fragrance', 'salicylates'], irritancy: 2 }),
  make('Lavender Oil', ['Lavandula angustifolia oil', 'Lavandula angustifolia'], 'Essential oil', 'Scented plant oil. Can irritate or sensitize skin.', { groups: ['fragrance', 'essential_oils'], irritancy: 2, cautionFor: ['sensitive'] }),
  make('Tea Tree Oil', ['Melaleuca alternifolia leaf oil', 'Melaleuca alternifolia'], 'Essential oil', 'Antibacterial, sometimes used for breakouts. Can cause allergy, especially when old.', { groups: ['essential_oils'], irritancy: 2, cautionFor: ['sensitive'], helps: ['acne'] }),
  make('Citrus Peel Oil', ['Citrus aurantium peel oil', 'Citrus aurantium dulcis peel oil', 'Citrus limon peel oil', 'Citrus aurantium bergamia fruit oil', 'Citrus grandis peel oil'], 'Essential oil', 'Scented peel oil. Can irritate, and some types react with sunlight.', { groups: ['fragrance', 'essential_oils'], irritancy: 3, cautionFor: ['sensitive'] }),
  make('Mint and Eucalyptus Oil', ['Mentha piperita oil', 'Eucalyptus globulus leaf oil', 'Mentha arvensis leaf oil'], 'Essential oil', 'Gives a cooling scent. Can sting.', { groups: ['fragrance', 'essential_oils'], irritancy: 3, cautionFor: ['sensitive'] }),

  // Sunscreen filters
  make('Zinc Oxide', ['Zinc oxide nano'], 'Mineral UV filter', 'Protects from UVA and UVB and calms skin. A top choice for reactive skin.', { helps: ['redness', 'aging', 'dark_spots'] }),
  make('Titanium Dioxide', ['Titanium dioxide nano'], 'Mineral UV filter', 'A gentle mineral sunscreen, also used as a white pigment.'),
  make('Avobenzone', ['Butyl methoxydibenzoylmethane'], 'Chemical UV filter', 'Protects from UVA rays, which age skin. Occasionally causes sun-triggered reactions.', { groups: ['uv_filters'], irritancy: 1, helps: ['aging', 'dark_spots'] }),
  make('Octocrylene', [], 'Chemical UV filter', 'Protects from UVB and stabilizes avobenzone. Can cause allergy in some people.', { groups: ['uv_filters'], irritancy: 2 }),
  make('Oxybenzone', ['Benzophenone-3', 'Benzophenone-4'], 'Chemical UV filter', 'One of the UV filters most often linked to skin allergy.', { groups: ['uv_filters'], irritancy: 2, cautionFor: ['sensitive'] }),
  make('Ethylhexyl Salicylate', ['Octisalate', 'Homosalate'], 'Chemical UV filter', 'Protects from UVB rays.', { groups: ['uv_filters', 'salicylates'], irritancy: 1 }),
  make('Octinoxate', ['Ethylhexyl methoxycinnamate'], 'Chemical UV filter', 'Protects from UVB rays.', { groups: ['uv_filters'], irritancy: 1 }),
  make('Modern UV filters', ['Ethylhexyl triazone', 'Bis-ethylhexyloxyphenol methoxyphenyl triazine', 'Drometrizole trisiloxane', 'Methylene bis-benzotriazolyl tetramethylbutylphenol', 'Methylene bis-benzotriazolyl tetramethylbutylphenol nano', 'Terephthalylidene dicamphor sulfonic acid', 'Diethylamino hydroxybenzoyl hexyl benzoate', 'Phenylbenzimidazole sulfonic acid', 'Diethylhexyl butamido triazone', 'Tris-biphenyl triazine'], 'Chemical UV filter', 'Newer, stable sunscreen filters that rarely irritate.', { groups: ['uv_filters'], helps: ['aging', 'dark_spots'] }),
  make('Aluminum Chlorohydrate', ['Aluminum zirconium tetrachlorohydrex gly'], 'Antiperspirant', 'Temporarily blocks sweat. Can sting freshly shaved skin.', { irritancy: 1 }),
];
