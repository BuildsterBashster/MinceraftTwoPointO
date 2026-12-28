/* ---------- Minecraft Java texture packs ----------
   The player picks a .zip on this device. Only the pictures the game needs are read out of it; nothing is sent anywhere,
   and nothing from Minecraft is part of this file. Whatever a pack leaves out keeps the game's own look. */
const PACK_FILES = {               // what the game needs, and what packs of different ages call it
  grassTop:['block/grass_block_top','blocks/grass_top'], grassSide:['block/grass_block_side','blocks/grass_side'],
  turf:['block/grass_block_side_overlay','blocks/grass_side_overlay'], dirt:['block/dirt','blocks/dirt'], stone:['block/stone','blocks/stone'],
  bark:['block/oak_log','blocks/log_oak','blocks/tree_side'], cut:['block/oak_log_top','blocks/log_oak_top','blocks/tree_top'],
  leaves:['block/oak_leaves','blocks/leaves_oak','blocks/leaves'], brick:['block/bricks','blocks/brick'], sand:['block/sand','blocks/sand'],
  gold:['block/gold_block','blocks/gold_block','blocks/blockgold'], snow:['block/snow','blocks/snow'], water:['block/water_still','blocks/water_still','blocks/water'],
  tuft:['block/short_grass','block/grass','blocks/tallgrass'], tallLow:['block/tall_grass_bottom','blocks/double_plant_grass_bottom'], tallHigh:['block/tall_grass_top','blocks/double_plant_grass_top'],
  yellow:['block/dandelion','blocks/flower_dandelion','blocks/flower'], white:['block/oxeye_daisy','blocks/flower_oxeye_daisy'], red:['block/poppy','blocks/flower_rose','blocks/rose'],
  purple:['block/allium','blocks/flower_allium'], pink:['block/pink_tulip','blocks/flower_tulip_pink'], fern:['block/fern','blocks/fern'],
  deadBush:['block/dead_bush','blocks/deadbush'], blue:['block/cornflower','blocks/cornflower','block/blue_orchid','blocks/flower_blue_orchid'],
  cherryBark:['block/cherry_log'], cherryCut:['block/cherry_log_top'], cherryLeaves:['block/cherry_leaves'], cherryPlanks:['block/cherry_planks'],
  pineBark:['block/spruce_log','blocks/log_spruce','blocks/tree_spruce'], pineCut:['block/spruce_log_top','blocks/log_spruce_top','blocks/tree_top'], pineLeaves:['block/spruce_leaves','blocks/leaves_spruce'], pinePlanks:['block/spruce_planks','blocks/planks_spruce','blocks/wood_spruce'],
  jungleBark:['block/jungle_log','blocks/log_jungle','blocks/tree_jungle'], jungleCut:['block/jungle_log_top','blocks/log_jungle_top','blocks/tree_top'], jungleLeaves:['block/jungle_leaves','blocks/leaves_jungle'], oakPlanks:['block/oak_planks','blocks/planks_oak','blocks/wood'],
  redSand:['block/red_sand','blocks/red_sand'], terracotta:['block/terracotta','blocks/hardened_clay','blocks/clayhardened'], orange:['block/orange_terracotta','blocks/hardened_clay_stained_orange'],
  ochre:['block/yellow_terracotta','blocks/hardened_clay_stained_yellow'], cream:['block/white_terracotta','blocks/hardened_clay_stained_white'], rust:['block/red_terracotta','blocks/hardened_clay_stained_red'],
  umber:['block/brown_terracotta','blocks/hardened_clay_stained_brown'], sandstone:['block/sandstone','blocks/sandstone_normal','blocks/sandstone_side'], sandstoneTop:['block/sandstone_top','blocks/sandstone_top'],
  moss:['block/moss_block'], snowySide:['block/grass_block_snow','blocks/grass_side_snowed','blocks/snow_side'], ice:['block/ice','blocks/ice'], packedIce:['block/packed_ice','blocks/ice_packed'], blueIce:['block/blue_ice'],
  andesite:['block/andesite','blocks/stone_andesite'], granite:['block/granite','blocks/stone_granite'], diorite:['block/diorite','blocks/stone_diorite'], copper:['block/copper_ore'], cobble:['block/cobblestone','blocks/cobblestone'],
  birchBark:['block/birch_log','blocks/log_birch','blocks/tree_birch'], birchCut:['block/birch_log_top','blocks/log_birch_top','blocks/tree_top'], birchLeaves:['block/birch_leaves','blocks/leaves_birch','blocks/leaves'], birchPlanks:['block/birch_planks','blocks/planks_birch','blocks/wood_birch'],
  flowerLeaves:['block/flowering_azalea_leaves'], darkBark:['block/dark_oak_log','blocks/log_big_oak'], darkCut:['block/dark_oak_log_top','blocks/log_big_oak_top'], darkLeaves:['block/dark_oak_leaves','blocks/leaves_big_oak'], darkPlanks:['block/dark_oak_planks','blocks/planks_big_oak'],
  cactus:['block/cactus_side','blocks/cactus_side'], cactusTop:['block/cactus_top','blocks/cactus_top'], pumpkin:['block/pumpkin_side','blocks/pumpkin_side'], pumpkinTop:['block/pumpkin_top','blocks/pumpkin_top'],
  calcite:['block/calcite'], lava:['block/lava_still','blocks/lava_still','blocks/lava'], rooted:['block/rooted_dirt'], gravel:['block/gravel','blocks/gravel'], mossCobble:['block/mossy_cobblestone','blocks/cobblestone_mossy','blocks/stonemoss'],
  wool:['block/white_wool','blocks/wool_colored_white','blocks/cloth_0'], copperBlock:['block/copper_block'], oldCopper:['block/oxidized_copper'], hay:['block/hay_block_side','blocks/hay_block_side'], hayTop:['block/hay_block_top','blocks/hay_block_top'],
  pad:['block/lily_pad','blocks/waterlily'], vine:['block/cave_vines_plant_lit'], vineTip:['block/cave_vines_lit'], lilacLow:['block/lilac_bottom','blocks/double_plant_syringa_bottom'], lilacHigh:['block/lilac_top','blocks/double_plant_syringa_top'],
  torch:['block/torch','blocks/torch_on','blocks/torch'], rail:['block/rail','blocks/rail_normal','blocks/rail'], grassMap:['colormap/grass','misc/grasscolor'], leafMap:['colormap/foliage','misc/foliagecolor'],
  pig:['entity/pig/temperate_pig','entity/pig/pig_temperate','entity/pig/pig','mob/pig'], warmPig:['entity/pig/warm_pig','entity/pig/pig_warm'], coldPig:['entity/pig/cold_pig','entity/pig/pig_cold'], saddle:['entity/equipment/pig_saddle/saddle','entity/pig/pig_saddle','mob/saddle'],
  sheep:['entity/sheep/sheep','mob/sheep'], fleece:['entity/sheep/sheep_wool','entity/sheep/sheep_fur','mob/sheep_fur']
};
// packs from before 2013 keep every block in one sheet of 16 x 16 pictures: column, row
const PACK_SHEET = {grassTop:[0,0],stone:[1,0],dirt:[2,0],grassSide:[3,0],brick:[7,0],red:[12,0],yellow:[13,0],sand:[2,1],bark:[4,1],cut:[5,1],gold:[7,1],turf:[6,2],tuft:[7,2],leaves:[4,3],snow:[2,4],water:[13,12],
  oakPlanks:[4,0],cobble:[0,1],deadBush:[7,3],fern:[8,3],ice:[3,4],snowySide:[4,4],pineBark:[4,7],pineCut:[5,1],pineLeaves:[4,8],jungleBark:[9,9],jungleCut:[5,1],jungleLeaves:[4,12],pinePlanks:[6,12],sandstoneTop:[0,11],sandstone:[0,12],
  gravel:[3,1],mossCobble:[4,2],wool:[0,4],cactusTop:[5,4],cactus:[6,4],pad:[12,4],pumpkinTop:[6,6],pumpkin:[6,7],birchBark:[5,7],birchCut:[5,1],birchLeaves:[4,3],birchPlanks:[6,13],lava:[13,14],torch:[0,5],rail:[0,8]};
// blocks an older pack does not know yet are made from its closest relative: the pack's pattern in this block's own colour
const PACK_KIN = {cherryBark:'bark',cherryCut:'cut',cherryLeaves:'leaves',cherryPlanks:'oakPlanks',pineBark:'bark',pineCut:'cut',pineLeaves:'leaves',pinePlanks:'oakPlanks',jungleBark:'bark',jungleCut:'cut',jungleLeaves:'leaves',
  redSand:'sand',orange:'terracotta',ochre:'terracotta',cream:'terracotta',rust:'terracotta',umber:'terracotta',moss:'grassTop',packedIce:'ice',blueIce:'ice',andesite:'stone',granite:'stone',diorite:'stone',copper:'stone',birchBark:'bark',birchCut:'cut',birchLeaves:'leaves',birchPlanks:'oakPlanks',flowerLeaves:'leaves',darkBark:'bark',darkCut:'cut',darkLeaves:'leaves',darkPlanks:'oakPlanks',
  calcite:'stone',rooted:'dirt',mossCobble:'cobble',oldCopper:'copperBlock'};
// block pictures by layer, as numbered in the painting code
const PACK_LAYER = {grassTop:0,grassSide:1,dirt:2,stone:3,bark:4,cut:5,leaves:6,brick:7,sand:8,gold:9,snow:10, cherryBark:14,cherryCut:15,cherryLeaves:16,pineBark:17,pineCut:18,pineLeaves:19,
  jungleBark:20,jungleCut:21,jungleLeaves:22,oakPlanks:23,cherryPlanks:24,pinePlanks:25,redSand:26,terracotta:27,orange:28,ochre:29,cream:30,rust:31,umber:32,sandstone:33,sandstoneTop:34,moss:35,
  snowySide:36,ice:37,packedIce:38,blueIce:39,andesite:40,granite:41,diorite:42,copper:43,cobble:44,
  birchBark:45,birchCut:46,birchLeaves:47,birchPlanks:48,flowerLeaves:49,darkBark:50,darkCut:51,darkLeaves:52,darkPlanks:53,cactus:54,cactusTop:55,pumpkin:56,pumpkinTop:57,calcite:58,lava:59,rooted:60,gravel:61,mossCobble:62,
  wool:63,copperBlock:64,oldCopper:65,hay:66,hayTop:67};
/* All the other pictures (KINDS.pics) already go by the names of today. This says what packs from before 2018 call them; an empty answer means that name did not change or did not exist. */
function olderName(n){
  const C = 'white|light_gray|gray|black|brown|red|orange|yellow|lime|green|cyan|light_blue|blue|purple|magenta|pink', W = {dark_oak:'big_oak'}, c = s => s==='light_gray' ? 'silver' : s, w = s => W[s]||s; let m; const is = re => m = new RegExp('^'+re+'$').exec(n);
  if(is('('+C+')_wool')) return 'wool_colored_'+c(m[1]); if(is('('+C+')_(concrete|concrete_powder|glazed_terracotta)')) return m[2]+'_'+c(m[1]); if(is('('+C+')_terracotta')) return 'hardened_clay_stained_'+c(m[1]); if(is('('+C+')_stained_glass')) return 'glass_'+c(m[1]); if(is('('+C+')_stained_glass_pane_top')) return 'glass_pane_top_'+c(m[1]);
  if(is('(\\w+)_planks')) return 'planks_'+w(m[1]); if(is('(\\w+)_log(_top)?') && !/^stripped/.test(n)) return 'log_'+w(m[1])+(m[2]||''); if(is('(\\w+)_leaves')) return 'leaves_'+w(m[1]); if(is('(\\w+)_sapling')) return 'sapling_'+(m[1]==='dark_oak' ? 'roofed_oak' : m[1]); if(is('(\\w+)_door_(top|bottom)')) return 'door_'+(m[1]==='oak' ? 'wood' : m[1])+(m[2]==='top' ? '_upper' : '_lower');
  if(is('(cracked|mossy|chiseled)_stone_bricks')) return 'stonebrick_'+(m[1]==='chiseled' ? 'carved' : m[1]); if(is('polished_(granite|diorite|andesite)')) return 'stone_'+m[1]+'_smooth'; if(is('(cut|chiseled)_(red_)?sandstone')) return (m[2]||'')+'sandstone_'+(m[1]==='cut' ? 'smooth' : 'carved'); if(is('(podzol)_(top|side)')) return 'dirt_podzol_'+m[2]; if(is('dirt_path_(top|side)')) return 'grass_path_'+m[1];
  if(is('(red|orange|white)_tulip')) return 'flower_tulip_'+m[1]; if(is('(sunflower|rose_bush|peony|large_fern)_(\\w+)')) return 'double_plant_'+{sunflower:'sunflower',rose_bush:'rose',peony:'paeonia',large_fern:'fern'}[m[1]]+'_'+m[2]; if(is('(brown|red)_mushroom(_block)?')) return m[2] ? 'mushroom_block_skin_'+m[1] : 'mushroom_'+m[1]; if(is('(wheat|carrots|potatoes|beetroots|nether_wart)_stage(\\d)')) return m[1]+'_stage_'+m[2]; if(is('(dispenser|dropper)_front')) return n+'_horizontal';
  return {stone_bricks:'stonebrick',smooth_stone:'stone_slab_top',smooth_stone_slab_side:'stone_slab_side',nether_bricks:'nether_brick',red_nether_bricks:'red_nether_brick',nether_quartz_ore:'quartz_ore',chiseled_quartz_block:'quartz_block_chiseled',chiseled_quartz_block_top:'quartz_block_chiseled_top',quartz_pillar:'quartz_block_lines',quartz_pillar_top:'quartz_block_lines_top',end_stone_bricks:'end_bricks',prismarine:'prismarine_rough',dark_prismarine:'prismarine_dark',red_sandstone:'red_sandstone_normal',
    farmland:'farmland_dry',farmland_moist:'farmland_wet',carved_pumpkin:'pumpkin_face_off',jack_o_lantern:'pumpkin_face_on',mushroom_stem:'mushroom_block_skin_stem',wet_sponge:'sponge_wet',slime_block:'slime',furnace_front:'furnace_front_off',redstone_lamp:'redstone_lamp_off',note_block:'noteblock',spawner:'mob_spawner',cobweb:'web',blue_orchid:'flower_blue_orchid',azure_bluet:'flower_houstonia',sugar_cane:'reeds',torch:'torch_on',redstone_torch:'redstone_torch_on',rail:'rail_normal',rail_corner:'rail_normal_turned',powered_rail:'rail_golden',powered_rail_on:'rail_golden_powered',detector_rail:'rail_detector',detector_rail_on:'rail_detector_powered',activator_rail:'rail_activator',activator_rail_on:'rail_activator_powered',anvil:'anvil_base',anvil_top:'anvil_top_damaged_0',oak_trapdoor:'trapdoor',fire_0:'fire_layer_0',fire_1:'fire_layer_1'}[n] || '';
}
const NEWER = {quartz_pillar:'quartz_pillar_side', purpur_pillar:'purpur_pillar_side', chain:'iron_chain', pitcher_plant_top:'pitcher_crop_top_stage_4', pitcher_plant_bottom:'pitcher_crop_bottom_stage_4'};                    // names that changed since
for(const n of KINDS.pics) if(!/chest_(front|side|top)$/.test(n)){ const o = olderName(n); PACK_FILES['+'+n] = [...(NEWER[n] ? ['block/'+NEWER[n]] : []), ...(o ? ['block/'+n,'blocks/'+o,'block/'+o,'blocks/'+n] : ['block/'+n])]; }
for(let k=0;k<6;k++) for(const [n,l] of [['dot','dot cross'],['line','line0 line']]) PACK_FILES['+dust_'+n+'_'+k] = l.split(' ').flatMap(q => ['block/redstone_dust_'+q,'blocks/redstone_dust_'+q]); for(const n of ['repeater','comparator']) PACK_FILES['+'+n].push('blocks/'+n+'_off');          // one picture in the pack for six shades of red
for(const w of ['melon','pumpkin']) for(let k=0;k<4;k++) PACK_FILES['+'+w+'_stem_'+k] = ['block/'+w+'_stem','blocks/'+w+'_stem_disconnected']; for(const w of ['melon','pumpkin']) PACK_FILES['+attached_'+w+'_stem'].push('blocks/'+w+'_stem_connected');          // one grey picture, in four greens
PACK_FILES['+firefly_bush_emissive'] = ['block/firefly_bush_emissive']; PACK_FILES.chest = ['entity/chest/normal']; PACK_FILES.chestender_ = ['entity/chest/ender']; PACK_FILES.chesttrapped_ = ['entity/chest/trapped']; for(const a of ['','exposed_','weathered_','oxidized_']) PACK_FILES['chest'+a+'copper_'] = ['entity/chest/copper'+(a && '_'+a.slice(0,-1))];
/* Pictures of things that packs keep unfolded on one sheet, or did so once. For each the sheets it can come from, the best first: the file, how wide it is in pixels of an ordinary pack, which
   parts of it go where (left, top, width and height there; left and top here; quarters turned to the right, 4 more: mirrored first), and the dye that takes the place of the red there */
const UNFOLDED = {};
{ const C = 'white light_gray gray black brown red orange yellow lime green cyan light_blue blue purple magenta pink'.split(' '), sheet = f => (PACK_FILES['sheet:'+f] = [f], 'sheet:'+f), put = (n, f, wide, parts, dye, fine) => (UNFOLDED[n] || (UNFOLDED[n] = [])).push({from:sheet(f), wide, parts, dye, fine});
  const LEG = xs => xs.map(x => [53,3,3,3,x,13]), PARTS = {head_up:[[6,6,16,16,0,0]], foot_up:[[6,28,16,16,0,0]], head_west:[[0,6,6,16,0,7,3],...LEG([0,3,6])], head_east:[[22,6,6,16,0,7,1],...LEG([7,10,13])], foot_west:[[0,28,6,16,0,7,3],...LEG([7,10,13])], foot_east:[[22,28,6,16,0,7,1],...LEG([0,3,6])], foot_south:[[22,22,16,6,0,7,2],...LEG([0,3,10,13])]};
  const EARLY = {head_up:['bed_head_top',3], foot_up:['bed_feet_top',3], head_west:['bed_head_side',4], head_east:['bed_head_side',0], foot_west:['bed_feet_side',4], foot_east:['bed_feet_side',0], foot_south:['bed_feet_end',0]};       // before 1.12 there were only red beds, on ordinary pictures
  for(const c of C) for(const k in PARTS){ for(const o of c==='light_gray' ? ['light_gray','silver'] : [c]) put(c+'_bed_'+k,'entity/bed/'+o,64,PARTS[k]); put(c+'_bed_'+k,'blocks/'+EARLY[k][0],16,[[0,0,16,16,0,0,EARLY[k][1]]],c==='red' ? undefined : c); }
  for(const o of ['red','white']) put('bed_head_north','entity/bed/'+o,64,[[6,0,16,6,0,7,2],...LEG([0,3,10,13])]); put('bed_head_north','blocks/bed_head_end',16,[[0,0,16,16,0,0]]); for(const o of ['red','white']) put('bed_down','entity/bed/'+o,64,[[28,6,16,16,0,0,2]]);
  for(const c of ['',...C]) for(const o of c==='light_gray' ? ['light_gray','silver'] : [c]) for(const [k,parts] of [['side',[[0,44,16,8,0,8],[0,16,16,12,0,0]]],['top',[[16,0,16,16,0,0]]],['bottom',[[32,28,16,16,0,0]]]]) put((c && c+'_')+'shulker_box_'+k,'entity/shulker/shulker'+(o && '_'+o),64,parts);
  for(const s of ['tip','frustum','middle','base']) put('standing_icicle_'+s,'block/icicle_'+s,16,[[0,0,16,16,0,0,2]]);
  // signs were unfolded like chests before they became blocks: board and post, or bar, chains and board. The oldest packs know only one, of oak
  { const board = [[2,0,24,2,0,0],[2,2,24,12,0,2],[26,2,2,12,24,2],[28,2,24,12,0,16],[0,2,2,12,24,16],[26,0,24,2,0,28],[2,16,2,14,28,0],[4,16,2,14,30,0],[6,16,2,14,28,16],[0,16,2,14,30,16],[4,14,2,2,28,30]], hung = [[4,0,16,4,0,0],[4,4,16,2,0,4],[24,4,16,2,0,7],[0,4,4,2,16,4],[20,4,4,2,16,7],[20,0,16,4,0,9],[0,6,3,6,22,7],[6,6,3,6,28,7],[14,6,12,6,20,0],[2,12,14,2,2,14],[2,14,14,10,2,16],[18,14,14,10,18,16],[16,14,2,10,16,16],[0,14,2,10,0,16],[16,12,14,2,2,26]];
    for(const n of KINDS.fine.map(l => KINDS.pics[l-69])){ const w = n.replace(/_(hanging_)?sign$/,''); if(/_hanging_/.test(n)) put(n,'entity/signs/hanging/'+w,64,hung,undefined,1); else { put(n,'entity/signs/'+w,64,board,undefined,1); if(w==='oak') put(n,'entity/sign',64,board,undefined,1); } } }
  for(const f of ['entity/banner/banner_base','entity/banner_base']) put('banner_wood',f,64,[[46,2,2,32,0,0],[48,2,2,32,2,0],[50,2,2,32,4,0],[44,2,2,32,6,0],[46,34,2,10,8,0],[48,34,2,10,10,0],[50,34,2,10,12,0],[44,34,2,10,14,0],[2,44,20,2,8,12],[24,44,20,2,8,14],[2,42,20,2,8,16],[22,42,20,2,8,18],[0,44,2,2,8,20],[22,44,2,2,10,20],[48,0,2,2,12,20]],undefined,1);
  for(const c of C) for(const f of ['entity/banner/base','entity/banner/banner_base','entity/banner_base']){ put(c+'_banner',f,64,[[1,1,20,32,0,0],[21,1,1,32,20,0],[0,1,1,32,21,0],[1,0,20,1,22,0,1]],'*'+c,1); put(c+'_banner_low',f,64,[[1,33,20,8,0,0],[21,33,1,8,20,0],[0,33,1,8,21,0],[21,0,20,1,0,8]],'*'+c,1); }          // the cloth is white in packs
  for(const [n,f] of [['skeleton_skull','skeleton/skeleton'],['wither_skeleton_skull','skeleton/wither_skeleton'],['zombie_head','zombie/zombie']]) put(n,'entity/'+f,64,[[0,8,32,8,0,8],[8,0,16,8,8,0]],undefined,1);
  put('conduit_shell','entity/conduit/base',32,[[0,6,6,6,0,0],[6,0,6,6,8,0]]); { const p = 'entity/decorated_pot/decorated_pot_'; put('decorated_pot_side',p+'side',16,[[1,0,14,16,0,0]]); put('decorated_pot_top',p+'base',32,[[0,13,14,14,0,0]]); put('decorated_pot_neck',p+'base',32,[[0,8,8,3,0,0],[0,11,6,1,0,4],[8,0,8,8,8,0]]); }
  put('bell_body','entity/bell/bell_body',32,[[6,6,6,7,0,0],[6,0,6,6,8,0],[8,21,8,2,0,8],[16,13,8,8,8,8]]); }
// what an older pack does not know yet takes the pattern of something alike, in the game's own colour
const MORE_KIN = [[/_sign$/,'oakPlanks'],[/^stripped_\w+_top$/,'cut'],[/^stripped_/,'oakPlanks'],[/_(log|stem)_top$|bamboo_block_top$/,'cut'],[/_(log|stem)$|bamboo_block$/,'bark'],[/_planks$|_mosaic$/,'oakPlanks'],[/_leaves$/,'leaves'],[/_door_top$/,'+oak_door_top'],[/_door_bottom$/,'+oak_door_bottom'],[/_trapdoor$/,'+oak_trapdoor'],[/_sapling$/,'+oak_sapling'],[/^(cracked_|mossy_)?(deepslate|tuff|polished_blackstone|mud|resin|quartz|end_stone)_(bricks|tiles)$/,'+stone_bricks'],[/^cracked_nether_bricks$|^red_nether_bricks$/,'+nether_bricks'],
  [/^cobbled_deepslate$|^blackstone$|^basalt_top$/,'cobble'],[/^(deepslate|tuff|calcite|smooth_basalt|dripstone_block|deepslate_top|blackstone_top)$/,'stone'],[/^polished_/,'+polished_andesite'],[/^(packed_)?mud$|^coarse_dirt$/,'dirt'],[/^(red_)?sandstone_top$/,'sandstoneTop'],[/copper$/,'copperBlock'],[/_concrete$/,'+white_concrete'],[/_concrete_powder$/,'+white_concrete_powder'],[/_(lapis|gold|iron|coal|diamond|emerald|redstone)_ore$/,null],[/^soul_soil$/,'+soul_sand']];
const TINTED = {...Object.fromEntries([0,1,2,3,4,5].flatMap(k => { const f = k/5, c = [(f*.6+(k ? .4 : .3))*255, Math.max(0,f*f*.7-.5)*255, 0]; return [['dust_dot_'+k,c],['dust_line_'+k,c]]; })), ...Object.fromEntries(['melon','pumpkin'].flatMap(w => [...[[16,251,2],[80,235,10],[144,219,18],[208,203,26]].map((c,k) => [w+'_stem_'+k,c]),['attached_'+w+'_stem',[224,199,28]]])), vine:1,acacia_leaves:1,mangrove_leaves:1,large_fern_bottom:0,large_fern_top:0,sugar_cane:0,bush:0,leaf_litter:2};               // grey in packs: takes the colour of leaves (1), of grass (0), of dry leaves (2)
const PACK_MAIN = [...Object.keys(PACK_LAYER),'water'], PACK_ANIMALS = ['pig','warmPig','coldPig','saddle','sheep','fleece'];

/* where a pack keeps the pictures of all other animals: under textures/entity/, the names of several versions of Java Edition, the best first */
const HIDE_FILES = (() => {
  const from = {cow0:'cow/temperate_cow cow/cow', cow1:'cow/warm_cow cow/temperate_cow cow/cow', cow2:'cow/cold_cow cow/temperate_cow cow/cow', chicken0:'chicken/temperate_chicken chicken', chicken1:'chicken/warm_chicken chicken/temperate_chicken chicken', chicken2:'chicken/cold_chicken chicken/temperate_chicken chicken',
    wolf0:'wolf/wolf', wolf1:'wolf/wolf_woods wolf/wolf', wolf2:'wolf/wolf_black wolf/wolf', wolf3:'wolf/wolf_rusty wolf/wolf', tameWolf0:'wolf/wolf_tame wolf/wolf', tameWolf1:'wolf/wolf_woods_tame wolf/wolf_tame', tameWolf2:'wolf/wolf_black_tame wolf/wolf_tame', tameWolf3:'wolf/wolf_rusty_tame wolf/wolf_tame', collar:'wolf/wolf_collar', fox0:'fox/fox', fox1:'fox/snow_fox',
    cat0:'cat/tabby cat/ocelot', cat1:'cat/black cat/tuxedo cat/all_black', cat2:'cat/red', cat3:'cat/siamese', cat4:'cat/white', cat5:'cat/british_shorthair', cat6:'cat/calico', ocelot0:'cat/ocelot', polar_bear0:'bear/polarbear', panda0:'panda/panda', panda1:'panda/panda_brown panda/brown_panda panda/panda', panda2:'panda/panda_lazy panda/lazy_panda panda/panda', panda3:'panda/panda_worried panda/worried_panda panda/panda', panda4:'panda/panda_playful panda/playful_panda panda/panda', panda5:'panda/panda_weak panda/weak_panda panda/panda', panda6:'panda/panda_aggressive panda/aggressive_panda panda/panda', bee0:'bee/bee', bee1:'bee/bee_nectar bee/bee', bat0:'bat bat/bat', turtle0:'turtle/turtle turtle/big_sea_turtle',
    squid0:'squid/squid squid', glow_squid0:'squid/glow_squid', cod0:'fish/cod', salmon0:'fish/salmon', puffer0:'fish/pufferfish', tropA:'fish/tropical_a', tropB:'fish/tropical_b', dolphin0:'dolphin dolphin/dolphin', donkey0:'horse/donkey', mule0:'horse/mule', horseSaddle:'equipment/horse_saddle/saddle horse/horse_brown horse/horse_white', donkeySaddle:'equipment/donkey_saddle/saddle equipment/horse_saddle/saddle horse/donkey', muleSaddle:'equipment/mule_saddle/saddle equipment/horse_saddle/saddle horse/mule', camelSaddle:'equipment/camel_saddle/saddle camel/camel', goat0:'goat/goat',
    camel0:'camel/camel', armadillo0:'armadillo armadillo/armadillo', zombie0:'zombie/zombie', husk0:'zombie/husk', drowned0:'zombie/drowned', drownedCoat:'zombie/drowned_outer_layer', skeleton0:'skeleton/skeleton', stray0:'skeleton/stray', strayCoat:'skeleton/stray_overlay', spider0:'spider/spider', cave_spider0:'spider/cave_spider', spiderEyes:'spider_eyes spider/spider_eyes', slime0:'slime/slime', magma_cube0:'slime/magmacube', silverfish0:'silverfish silverfish/silverfish', minecart0:'minecart/minecart minecart', trunk0:'chest/normal', trunk1:'chest/ender', trunk2:'chest/trapped', trunk3:'chest/copper', trunk4:'chest/copper_exposed', trunk5:'chest/copper_weathered', trunk6:'chest/copper_oxidized', shell0:'shulker/shulker'};
  const row = (name, folder, list) => list.split(' ').forEach((n,i) => { from[name+i] = folder+'/'+n; });
  row('boat','boat','oak spruce birch jungle acacia cherry dark_oak pale_oak mangrove bamboo'); ['oak','spruce','birch','jungle','acacia','','darkoak'].forEach((n,i) => { if(n) from['boat'+i] += ' boat/boat_'+n; });
  'white light_gray gray black brown red orange yellow lime green cyan light_blue blue purple magenta pink'.split(' ').forEach((c,i) => { from['shell'+(i+1)] = 'shulker/shulker_'+c+(c==='light_gray' ? ' shulker/shulker_silver' : ''); });
  row('rabbit','rabbit','brown white black white_splotched gold salt'); row('parrot','parrot','parrot_red_blue parrot_blue parrot_green parrot_yellow_blue parrot_grey'); row('llama','llama','creamy white brown gray'); row('horse','horse','horse_white horse_creamy horse_chestnut horse_brown horse_black horse_gray horse_darkbrown'); row('mark','horse','horse_markings_white horse_markings_whitefield horse_markings_whitedots horse_markings_blackdots');
  row('frog','frog','temperate_frog warm_frog cold_frog'); row('axolotl','axolotl','axolotl_lucy axolotl_wild axolotl_gold axolotl_cyan axolotl_blue'); for(const k of ['a','b']) row('trop'+k.toUpperCase(),'fish',[1,2,3,4,5,6].map(i => 'tropical_'+k+'_pattern_'+i).join(' '));
  // a name can be turned round (temperate_cow, cow_temperate) or have its folder in front (cat/red, cat/cat_red). The young: the same names with _baby
  const all = l => l.split(' ').flatMap(n => { const [a,b,c] = n.split('/'), w = b && !c ? b.split('_') : []; return ['entity/'+n, ...(w.length===2 ? [`entity/${a}/${w[1]}_${w[0]}`] : []), ...(w.length && !w.includes(a) ? [`entity/${a}/${a}_${b}`] : [])]; }), out = {};
  for(const [k,l] of Object.entries(from)){ out[k] = all(l).concat(k.endsWith('0') ? 'mob/'+l.split(' ').pop().split('/').pop() : []); const kind = k.replace(/\d+$/,''); if(kind==='mark' || kind==='collar' || kind==='drownedCoat' || kind==='tameWolf' || YOUNG[kind]) out[k+'b'] = all(l).map(n => n+'_baby'); }
  for(const [i,k] of ['temperate','warm','cold'].entries()) out['pig'+i+'b'] = [`entity/pig/pig_${k}_baby`,`entity/pig/${k}_pig_baby`,'entity/pig/pig_temperate_baby','entity/pig/pig_baby']; out.sheep0b = ['entity/sheep/sheep_baby']; out.fleeceb = ['entity/sheep/sheep_wool_baby'];
  return out;
})(), HIDE_NAMES = new Set(Object.values(HIDE_FILES).flat());
// the things you use, with the names of today and of long ago
const THING_FILES = Object.fromEntries(Object.entries({[BUCKET]:'bucket bucket_empty', [FULL_WATER]:'water_bucket bucket_water', [FULL_LAVA]:'lava_bucket bucket_lava', [SHEARS]:'shears', [SADDLE]:'saddle', [STICK]:'carrot_on_a_stick', [CARROT]:'carrot', [GOLDROOT]:'golden_carrot carrot_golden', [WHEAT]:'wheat', [SEEDS]:'wheat_seeds seeds_wheat', [BONE]:'bone', [BEEF]:'beef beef_raw', [FISH]:'cod fish_cod_raw', [BERRIES]:'sweet_berries', [WEED]:'seagrass', [SLIMEBALL]:'slime_ball slimeball', [BAMBOO]:'bamboo', [SPIDEREYE]:'spider_eye', [FLINT]:'flint_and_steel', [BONEMEAL]:'bone_meal dye_powder_white', [HOE]:'iron_hoe', [SHOVEL]:'iron_shovel', [AXE]:'iron_axe', [POTATO]:'potato', [BEETSEEDS]:'beetroot_seeds', [MELONSEEDS]:'melon_seeds seeds_melon', [PUMPKINSEEDS]:'pumpkin_seeds seeds_pumpkin', [TORCHSEEDS]:'torchflower_seeds', [PITCHERPOD]:'pitcher_pod', [MINECART]:'minecart minecart_normal', ...Object.fromEntries('oak_boat spruce_boat birch_boat jungle_boat acacia_boat cherry_boat dark_oak_boat pale_oak_boat mangrove_boat bamboo_raft'.split(' ').map((n,i) => [BOAT+i,n]))}).map(([id,l]) => [id,l.split(' ').flatMap(n => ['item/'+n,'items/'+n])])), THING_NAMES = new Set(Object.values(THING_FILES).flat());

// what a pack on the phone was read for: raised by hand when the reading changes, and by itself when the game knows more pictures than before. Then the kept pack is read once more
let packStamp = 0; const packVersion = () => { if(!packStamp){ let h = 13; for(const n of Object.values({...PACK_FILES,...HIDE_FILES,...THING_FILES,...AIR_FILES}).flat().join()) h = Math.imul(h,31)+n.charCodeAt(0)|0; packStamp = 13e6+(h>>>0)%1e6; } return packStamp; };
/* a small zip reader: the list at the end of the file says where everything is, so even huge packs are read bit by bit */
async function openZip(file){
  const view = async (a,b) => new DataView(await file.slice(a,b).arrayBuffer());
  const start = Math.max(0, file.size-65557), tail = await view(start, file.size);
  let i = tail.byteLength-22; while(i>=0 && tail.getUint32(i,true)!==0x06054b50) i--;
  if(i<0) throw new Error('That file is not a zip. Java packs are .zip files.');
  const size = tail.getUint32(i+12,true), from = start+i-size, shift = from-tail.getUint32(i+16,true);
  if(from<0 || size===0xffffffff) throw new Error('That zip could not be read.');
  const d = await view(from, from+size), text = new TextDecoder(), list = new Map();
  for(let p=0; p+46<=d.byteLength && d.getUint32(p,true)===0x02014b50;){
    const n = d.getUint16(p+28,true), name = text.decode(new Uint8Array(d.buffer,p+46,n)).replaceAll('\\','/').toLowerCase();
    list.set(name, {method:d.getUint16(p+10,true), packed:d.getUint32(p+20,true), full:d.getUint32(p+24,true), at:d.getUint32(p+42,true)+shift});
    p += 46+n+d.getUint16(p+30,true)+d.getUint16(p+32,true);
  }
  const read = async name => {
    const e = list.get(name); if(!e || e.full>64e6) return null;
    const h = await view(e.at, e.at+30), a = e.at+30+h.getUint16(26,true)+h.getUint16(28,true), part = file.slice(a, a+e.packed);
    if(e.method===0) return part.arrayBuffer();
    if(e.method!==8) return null;
    if(!self.DecompressionStream) throw new Error('This browser is too old to open zip files. Please update it.');
    return new Response(part.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  };
  return {names:[...list.keys()], read};
}
/* pick the needed files out of the pack; the one closest to the top wins, so packs inside an extra folder work too */
async function readPack(file){
  const zip = await openZip(file), found = new Map();
  for(const name of zip.names){
    const m = /^(.*?)textures\/((?:blocks?|colormap|misc)\/[^/]+|environment\/(?:rain|snow)|particle\/splash_[0-3])\.png$/.exec(name) || /^(.*?)textures\/(entity\/(?:sign|banner_base|(?:pig|sheep|chest|bed|bell|shulker|conduit|decorated_pot|signs|signs\/hanging|banner|skeleton|zombie|equipment\/pig_saddle)\/[^/]+))\.png$/.exec(name) || /^(.*?)(mob\/(?:pig|saddle|sheep|sheep_fur)|terrain)\.png$/.exec(name) || [/^(.*?)textures\/(entity\/[^.]+)\.png$/, /^(.*?)(mob\/[^/.]+)\.png$/, /^(.*?)textures\/(items?\/[^/.]+)\.png$/].map(r => r.exec(name)).find(q => q && (HIDE_NAMES.has(q[2]) || THING_NAMES.has(q[2])));
    if(!m || (/assets\//.test(m[1]) && !/assets\/minecraft\/$/.test(m[1]))) continue;
    const old = found.get(m[2]); if(!old || name.length<old.length) found.set(m[2], name);
  }
  // animal pictures in unusual places (mod folders, numbered folders) are better than none
  const loose = {pig:/(^|\/)(temperate_pig|pig_temperate|pig)\d*\.png$/, warmPig:/(^|\/)(warm_pig|pig_warm)\d*\.png$/, coldPig:/(^|\/)(cold_pig|pig_cold)\d*\.png$/, saddle:/(pig_saddle\/saddle|(^|\/)pig_saddle)\.png$/, sheep:/(^|\/)sheep\d*\.png$/, fleece:/(^|\/)(sheep_wool|sheep_fur)\d*\.png$/};
  for(const [role,re] of Object.entries(loose)) if(!PACK_FILES[role].some(n => found.has(n))){ const far = zip.names.filter(n => re.test(n) && /(^|\/)(entity|mob|equipment)\//.test(n)).sort((a,b) => a.length-b.length)[0]; if(far) found.set(PACK_FILES[role][0], far); }
  const files = {}, about = zip.names.find(n => /(^|\/)pack\.mcmeta$/.test(n)); let format = 0; if(about) try{ const q = JSON.parse(new TextDecoder().decode(await zip.read(about)).replace(/^\uFEFF/,'')).pack; format = Number(q.pack_format ?? [q.min_format].flat()[0])||0; }catch(e){}
  const text = b => b ? new TextDecoder().decode(b) : null;
  await Promise.all(Object.entries(PACK_FILES).map(async ([role,names]) => {
    const name = [...names, ...names.map(n=>n.replace(/^block\//,'blocks/'))].map(n=>found.get(n)).find(Boolean); if(!name) return;       // some packs carry newer blocks in the old folder
    const [png,meta] = await Promise.all([zip.read(name).catch(e=>{ if(/browser/.test(e.message)) throw e; return null; }), zip.read(name+'.mcmeta').catch(()=>null)]);
    if(png) files[role] = {png, meta: text(meta)};
  }));
  const once = new Map(), png2 = n => { if(!once.has(n)) once.set(n, zip.read(n).catch(() => null)); return once.get(n); };          // one picture may dress several
  await Promise.all(Object.entries(HIDE_FILES).map(async ([k,names]) => { const n = names.map(q => found.get(q)).find(Boolean), png = n && await png2(n); if(png) files['hide:'+k] = {png, meta:null}; })); await Promise.all(Object.entries(THING_FILES).map(async ([id,names]) => { const n = names.map(q => found.get(q)).find(Boolean), png = n && await png2(n); if(png) files['thing:'+id] = {png, meta:null}; })); await Promise.all(Object.entries(AIR_FILES).map(async ([k,names]) => { const n = names.map(q => found.get(q)).find(Boolean), png = n && await png2(n); if(png) files['air:'+k] = {png, meta:null}; }));
  if(!PACK_MAIN.some(r=>files[r]) && found.has('terrain')){
    const png = await zip.read(found.get('terrain')); for(const [role,cell] of Object.entries(PACK_SHEET)) files[role] = {png, meta:null, cell};
  }
  if(!PACK_MAIN.some(r=>files[r]) && !PACK_ANIMALS.some(r=>files[r]) && !Object.keys(files).some(r => r.startsWith('hide:'))) throw new Error('No block or animal textures found in that zip. It needs to be a Java Edition texture (resource) pack.');
  return {version:packVersion(), format, zip:file, name:String(file.name || file.packName || 'Texture pack').replace(/\.(zip|jar)$/i,'').replace(/§./g,'').slice(0,80), files};
}

/* turn the pack's pictures into the three sets the renderer uses */
async function buildPack(files, format=0){
  const img = {}, sheets = new Map();
  const hides = Object.keys(files).filter(r => r.startsWith('hide:')).length; await Promise.all([...new Set(Object.entries(files).filter(([r]) => !/^(hide|air):/.test(r)).map(([,f])=>f.png))].map(png => createImageBitmap(new Blob([png],{type:'image/png'})).then(im=>sheets.set(png,im)).catch(()=>{})));
  for(const [role,f] of Object.entries(files)) if(sheets.has(f.png)) img[role] = sheets.get(f.png);
  const things = {}; for(const r in img) if(r.startsWith('thing:')){ const im = img[r], w = Math.min(64,im.width), c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'); g.imageSmoothingEnabled = im.width>w; g.drawImage(im,0,0,im.width,Math.min(im.height,im.width),0,0,w,w); things[r.slice(6)] = c; }       // a longer picture moves; its first moment is taken
  const wide = r => files[r].cell ? img[r].width/16 : img[r].width, main = PACK_MAIN.filter(r=>img[r]);
  if(!main.length && !PACK_ANIMALS.some(r=>img[r]) && !hides) throw new Error('The pictures in that pack could not be read.');
  // sharpness: what most of the pack uses, in steps the graphics chip likes, and no more than a phone can carry
  const widths = main.length ? main.map(wide).sort((a,b)=>a-b) : [16], small = PHONE || (navigator.deviceMemory||8)<4, most = small?128:256;
  const N = Math.max(16, Math.min(most, 2**Math.round(Math.log2(widths[widths.length>>1])))), grid = Math.max(2, Math.min(8, (small?256:512)/N)), S = N*grid;

  const canvas2 = document.createElement('canvas'), pen = canvas2.getContext('2d', {willReadFrequently:true});
  // animals: a pack from before the warm and cold pigs has one skin for all three
  const skins = {...OWN.skins}; let animals = 0;
  for(const [name,...roles] of [['pig0','pig'],['pig1','warmPig','pig'],['pig2','coldPig','pig'],['saddle','saddle'],['sheep','sheep'],['coat','fleece']]){ const role = roles.find(r => img[r]); if(!role) continue; const im = img[role], w = Math.min(im.width, small ? 256 : 512), h = Math.round(im.height*w/im.width); if(w<32 || h<w/2 || h>w) continue;
    canvas2.width = w; canvas2.height = h; pen.imageSmoothingEnabled = w<im.width; pen.imageSmoothingQuality = 'high'; pen.drawImage(im,0,0,w,h); skins[name] = {w, h, px:new Uint8Array(pen.getImageData(0,0,w,h).data)}; animals++; }
  if(!main.length){ for(const im of sheets.values()) im.close?.(); return {...OWN, skins, animals, things, sharp:0, count:0, kin:0}; }            // some packs only change the animals
  const clip = role => { try{ return JSON.parse(files[role].meta).animation || {}; }catch(e){ return null; } };
  // one still of a picture as n x n pixels, top row first; animated pictures are strips with the moments below each other
  const still = (role, n, moment=0) => {
    const im = img[role], cell = files[role].cell, w = wide(role), h = cell ? w : Math.min(im.height, clip(role)?.height || w);
    canvas2.width = canvas2.height = n; pen.imageSmoothingEnabled = w>n; pen.imageSmoothingQuality = 'high';
    pen.drawImage(im, cell?cell[0]*w:0, cell?cell[1]*w:moment*h, w, h, 0, 0, n, n);
    return pen.getImageData(0,0,n,n).data;
  };
  const moments = role => { const h = files[role].cell ? wide(role) : clip(role)?.height || wide(role); return files[role].cell ? 1 : Math.max(1, Math.floor(img[role].height/h)); };
  const first = role => { const f = clip(role)?.frames?.[0]; const k = typeof f==='object' ? f?.index : f; return Number.isInteger(k) && k<moments(role) ? k : 0; };
  const dye = (px, c) => { for(let i=0;i<px.length;i+=4) for(let k=0;k<3;k++) px[i+k] = px[i+k]*c[k]/255; return px; };
  // grass and leaves are grey in packs and take their colour from the pack's climate map; this is the spot for mild open land
  const climate = (role, plain, u=.2, v=.68) => { if(!img[role]) return plain; const im = img[role]; canvas2.width = im.width; canvas2.height = im.height; pen.drawImage(im,0,0);
    const c = pen.getImageData(Math.min(im.width-1,im.width*u|0), Math.min(im.height-1,im.height*v|0), 1, 1).data; return c[3] ? [c[0],c[1],c[2]] : plain; };
  const GRASS = climate('grassMap', [145,189,89]), LEAF = climate('leafMap', [119,171,47]);
  // the green of the other islands, from the same map: groves and dry land have a fixed colour in Java, the rest follows the climate
  const near = c => c.map((v,k) => Math.max(.4, Math.min(2.2, v/Math.max(12,GRASS[k])))), tones = [[1,1,1], near([182,219,97]), near(climate('grassMap',[89,201,60],.05,.145)), near(climate('grassMap',[128,180,151],1,1)), near([144,129,77]), near(climate('grassMap',[138,182,137],.8,.94)), near(climate('grassMap',[136,187,103],.4,.64)), near([106,112,57])];
  const solid = (px, dark=0) => {                                  // fill see-through parts, for leaves with a deep shade of their own colour
    let r=0,g=0,b=0,n=0; for(let i=0;i<px.length;i+=4) if(px[i+3]>127){ r+=px[i]; g+=px[i+1]; b+=px[i+2]; n++; }
    const c = n ? [r/n*dark,g/n*dark,b/n*dark] : [0,0,0];
    for(let i=0;i<px.length;i+=4){ const a = px[i+3]/255; for(let k=0;k<3;k++) px[i+k] = px[i+k]*a+c[k]*(1-a); px[i+3] = 255; } return px; };
  const over = (px, top) => { for(let i=0;i<px.length;i+=4){ const a = top[i+3]/255; for(let k=0;k<3;k++) px[i+k] = px[i+k]*(1-a)+top[i+k]*a; px[i+3] = 255; } return px; };

  const clean = px => { let c=[0,0,0],n=0; for(let i=0;i<px.length;i+=4) if(px[i+3]>127){ for(let k=0;k<3;k++) c[k]+=px[i+k]; n++; }
    for(let i=0;i<px.length;i+=4) if(px[i+3]<8) for(let k=0;k<3;k++) px[i+k] = n?c[k]/n:0; return px; };
  const plain = px => solid(px), clear = px => { for(let i=3;i<px.length;i+=4) px[i] = 255; return px; };
  const finish = {                                                 // what a picture still needs after it is read; everything else is used as it is
    grassTop:px=>solid(dye(px,GRASS)), grassSide:px=>img.turf ? over(solid(px), dye(still('turf',N,first('turf')),GRASS)) : solid(px),
    leaves:px=>solid(dye(px,LEAF),.42), jungleLeaves:px=>solid(dye(px,LEAF),.42), cherryLeaves:px=>solid(px,.5), pineLeaves:px=>solid(dye(px,[97,153,97]),.42),     // pine green is fixed in Java, cherry has its own colour
    birchLeaves:px=>solid(dye(px,[128,167,85]),.42), darkLeaves:px=>solid(dye(px,LEAF),.42), flowerLeaves:px=>solid(px,.5), cactus:px=>solid(px,.45), cactusTop:px=>solid(px,.45), ice:clear};
  const looks = Array(LAYERS).fill(null);
  for(const [role,l] of Object.entries(PACK_LAYER)) if(img[role]) looks[l] = (finish[role]||plain)(still(role, N, first(role)));
  let kin = 0;
  for(const [role,from] of Object.entries(PACK_KIN)) if(!img[role] && img[from]){
    const l = PACK_LAYER[role], base = still(from, N, first(from)), px = new Uint8ClampedArray(base), mine = OWN.blocks.data.subarray(l*TEX*TEX*4,(l+1)*TEX*TEX*4), c = [0,0,0];
    let sum = 0, n = 0; const tone = i => base[i]*.3+base[i+1]*.59+base[i+2]*.11;
    for(let i=0;i<mine.length;i+=4) for(let k=0;k<3;k++) c[k] += mine[i+k]*4/mine.length;
    for(let i=0;i<px.length;i+=4) if(px[i+3]>127){ sum += tone(i); n++; }
    for(let i=0;i<px.length;i+=4){ const t = Math.min(1.9, tone(i)*n/Math.max(1,sum)); for(let k=0;k<3;k++) px[i+k] = c[k]*t; }
    if(role==='copper') for(let y=0;y<N;y++) for(let x=0;x<N;x++){             // stone stays the pack's stone; the nuggets are the game's
      const o = ((15-(y*16/N|0))*TEX+(x*16/N|0))*4, i = (y*N+x)*4, ore = Math.max(mine[o],mine[o+1],mine[o+2])-Math.min(mine[o],mine[o+1],mine[o+2])>45;
      for(let k=0;k<3;k++) px[i+k] = ore ? mine[o+k] : base[i+k]; }
    looks[l] = /Leaves/.test(role) ? solid(px,.5) : plain(px); kin++;
  }
  looks[11] = looks[2]; looks[12] = looks[8];
  if(looks[19]){                                                   // snow on pine branches: the pack's needles under its snow, in the shape of the game's own
    const px = looks[68] = looks[19].slice(), snow = looks[10], own = OWN.blocks.data;
    for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const o = ((68*TEX+15-(y*16/N|0))*TEX+(x*16/N|0))*4, i = (y*N+x)*4; if(own[o]>190) for(let k=0;k<3;k++) px[i+k] = snow ? snow[i+k] : own[o+k]; }
  }
  const data = new Uint8Array(S*S*4*LAYERS), to = new Uint32Array(data.buffer), own = new Uint32Array(OWN.blocks.data.buffer);
  let seed = 7; const rnd = n => (seed = seed*16807%2147483647)%n;
  looks.forEach((px,l) => {
    const at = l*S*S;
    if(!px){ for(let y=0;y<S;y++) for(let x=0;x<S;x++) to[at+y*S+x] = own[l*TEX*TEX+((y*16/N|0)&127)*TEX+((x*16/N|0)&127)]; return; }
    const src = new Uint32Array(px.buffer), turns = [0,11,12,26,35].includes(l), flips = [3,40,41,42,58,60,61].includes(l);       // tops are turned at random and stone mirrored, to hide the repeats
    for(let j=0;j<grid;j++) for(let i=0;i<grid;i++){
      const t = i+j&&turns ? rnd(4) : 0, m = i+j&&flips ? rnd(2) : 0;
      for(let y=0;y<N;y++) for(let x=0;x<N;x++){
        const a = m||t===2 ? N-1-x : t===1 ? y : t===3 ? N-1-y : x, b = t===2 ? N-1-y : t===1 ? N-1-x : t===3 ? x : y;
        to[at+(j*N+N-1-y)*S+i*N+x] = src[b*N+a];
      }
    }
  });

  // plants: one picture each, one block wide with room for two high
  const P = Math.min(N,64), leafy = new Uint8Array(P*P*2*4*LEAFKINDS), tall = img.tallLow&&img.tallHigh ? 2 : 1, ownP = OWN.plants.data;
  const plant = (kind, up, px) => { for(let y=0;y<P;y++) leafy.set(px.subarray((P-1-y)*P*4,(P-y)*P*4), ((kind*2+up)*P+y)*P*4); };
  const flower = {8:'yellow',9:'white',10:'red',11:'purple',12:'pink',14:'deadBush',15:'blue',16:'pad',17:'vine',18:'vineTip',19:'lilacLow',20:'torch',21:'rail'};
  for(let k=0;k<LEAFKINDS;k++){
    const role = flower[k] || (k===13 ? 'fern' : k===7&&tall===2 ? 'tallLow' : 'tuft'), colour = k===16 ? [32,128,48] : flower[k] ? [255,255,255] : GRASS;
    if(img[role]){ plant(k,0,clean(dye(still(role,P,first(role)),colour))); if(role==='tallLow') plant(k,1,clean(dye(still('tallHigh',P,first('tallHigh')),GRASS))); if(role==='lilacLow'&&img.lilacHigh) plant(k,1,clean(still('lilacHigh',P,first('lilacHigh')))); }
    else for(let y=0;y<P*2;y++) for(let x=0;x<P;x++){ const o = (k*512+(y*16/P|0)*16+(x*16/P|0))*4; leafy.set(ownP.subarray(o,o+4), ((k*2*P+y)*P+x)*4); }
  }

  // water: every moment of the animation is its own picture, so playing it costs nothing
  let water = OWN.water;
  if(img.water){
    const W = Math.min(N,64), count = Math.min(64, moments('water')), wet = new Uint8Array(W*W*4*count), meta = clip('water') || {};
    let colour = 0, light = 0; const pics = [];
    for(let f=0;f<count;f++){ const px = solid(still('water',W,f),1); pics.push(px); for(let i=0;i<px.length;i+=64){ const hi = Math.max(px[i],px[i+1],px[i+2]); colour += hi-Math.min(px[i],px[i+1],px[i+2]); light += hi; } }
    pics.forEach((px,f) => { if(colour<light*.12) dye(px,[63,118,228]);        // newer packs have grey water that the game colours
      for(let y=0;y<W;y++) wet.set(px.subarray((W-1-y)*W*4,(W-y)*W*4), (f*W+y)*W*4); });
    let order = Array.isArray(meta.frames) ? meta.frames.map(f=>typeof f==='object'&&f?f.index:f).filter(k=>Number.isInteger(k)&&k>=0&&k<count) : [];
    if(!order.length) order = [...Array(count).keys()];
    water = {data:wet, size:W, grid:1, frames:count, order, beat:Math.max(1,Number(meta.frametime)||1)*.05, crisp:true};
  }
  /* the many other pictures: one each. A pack's own, or the pattern of something alike in the colour of the game's picture, or the game's picture */
  const M = Math.max(32, Math.min(N, small ? 64 : 128)), names = KINDS.pics, more = new Uint8Array(M*M*4*names.length), ownM = OWN.more, whole = new Set(KINDS.whole); let extra = 0;
  const tint = n => { const o = names.indexOf(n)*ownM.size*ownM.size*4, c = [0,0,0], m = ownM.size*ownM.size; for(let i=0;i<m;i++) for(let k=0;k<3;k++) c[k] += ownM.data[o+i*4+k]/m; return c; };          // the colour of one of the game's pictures
  const dress = (px, n, l) => { if(TINTED[n]!==undefined) dye(px, Array.isArray(TINTED[n]) ? TINTED[n] : [GRASS,LEAF,[160,112,66]][TINTED[n]]); if(n==='water_still'){ let c = 0, h = 0; for(let i=0;i<px.length;i+=4){ const m = Math.max(px[i],px[i+1],px[i+2]); h += m; c += m-Math.min(px[i],px[i+1],px[i+2]); } if(c<h*.12) dye(px,[63,118,228]); px = solid(px,1); } return whole.has(l) ? solid(px, /_leaves$/.test(n) ? .42 : 0) : clean(px); }, from9 = [];          // from9: where each picture came from: 2 the pack, 1 its pattern, 0 the game
  names.forEach((n,l) => {
    const role = '+'+n, o0 = l*ownM.size*ownM.size*4, mine = (x,y) => o0+((15-y)*ownM.size+x)*4; let px = null;                   // mine: a pixel of the game's picture, y from the top
    const box6 = /^(\w+_)?chest_(front|side|top)$/.exec(n), lidded = box6 && img['chest'+(box6[1]||'')]; if(lidded) px = chestSide(lidded, box6[2], M, format, canvas2, pen);
    else if(img[role]) px = dress(still(role, M, first(role)), n, l);
    if(!px && UNFOLDED[n]){ const q = UNFOLDED[n].find(q => img[q.from]); if(q){ px = unfolded(img[q.from], q, M, canvas2, pen); if(q.dye && q.dye[0]==='*'){ const c = tint(q.dye.slice(1)+'_banner'); for(let i=0;i<px.length;i+=4) for(let k=0;k<3;k++) px[i+k] = Math.min(255,px[i+k]*c[k]/235); } else if(q.dye) redye(px, tint(q.dye+'_bed_foot_up')); } }
    from9[l] = px ? 2 : 0; if(px) extra++;
    else { const from = (MORE_KIN.find(([re]) => re.test(n))||[])[1]; if(from && img[from] && from!==role){
        px = still(from, M, first(from)); const c = [0,0,0]; let q = 0, sum = 0, k2 = 0; for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const i = mine(x,y); if(ownM.data[i+3]>99){ for(let k=0;k<3;k++) c[k] += ownM.data[i+k]; q++; } } for(let k=0;k<3;k++) c[k] /= q||1;
        const tone = i => px[i]*.3+px[i+1]*.59+px[i+2]*.11; for(let i=0;i<px.length;i+=4) if(px[i+3]>127){ sum += tone(i); k2++; } for(let i=0;i<px.length;i+=4){ const t = Math.min(1.9, tone(i)*k2/Math.max(1,sum)); for(let k=0;k<3;k++) px[i+k] = c[k]*t; } px = whole.has(l) ? solid(px, /_leaves$/.test(n) ? .5 : 0) : clean(px); kin++; from9[l] = 1; } }
    for(let y=0;y<M;y++) for(let x=0;x<M;x++){ const t = (l*M*M+(M-1-y)*M+x)*4; if(px){ const i = (y*M+x)*4; for(let k=0;k<4;k++) more[t+k] = px[i+k]; } else { const s = FINE.has(l+69) ? 32 : 16, i = o0+((s-1-(y*s/M|0))*ownM.size+(x*s/M|0))*4; for(let k=0;k<4;k++) more[t+k] = ownM.data[i+k]; } }          // pictures of 32 points fill their page
  });
  /* what moves (film.js): the moments of the pack, in its order and at its pace. Where it wants a soft change, the steps in between are worked out here */
  const film = (() => {
    const parts = [], list = [], own = filmNow(), pageO = own.size*own.size*4, put = px => { const out = new Uint8Array(M*M*4); for(let y=0;y<M;y++) out.set(px.subarray((M-1-y)*M*4,(M-y)*M*4), y*M*4); return parts.push(out)-1; };
    [...REELS9,'lava_still'].forEach((n,i) => {
      const lava = n==='lava_still', l = lava ? -1 : names.indexOf(n), glow = n==='firefly_bush' && img['+firefly_bush_emissive'] ? '+firefly_bush_emissive' : '', role = glow || (lava ? 'lava' : '+'+n), at = [], t = [];
      if(lava ? !img.lava : !from9[l]){ own.list[i].at.forEach((k,j) => { const px = new Uint8ClampedArray(M*M*4); for(let y=0;y<M;y++) for(let x=0;x<M;x++){ const o = k*pageO+((15-(y*16/M|0))*own.size+(x*16/M|0))*4; for(let c=0;c<4;c++) px[(y*M+x)*4+c] = own.data[o+c]; } at.push(put(px)); t.push(own.list[i].t[j]); }); return list.push({at,t}); }
      if(!lava && from9[l]===1 || !img[role]){ const o = l*M*M*4; parts.push(more.slice(o,o+M*M*4)); return list.push({at:[parts.length-1], t:[1]}); }
      const meta = clip(role)||{}, count = moments(role), time = Math.max(1,Number(meta.frametime)||1); let order = (Array.isArray(meta.frames) ? meta.frames : []).map(f => f && typeof f==='object' ? [f.index,Math.max(1,Number(f.time)||time)] : [f,time]).filter(([k]) => Number.isInteger(k) && k>=0 && k<count); if(!order.length) order = [...Array(count).keys()].map(k => [k,time]);
      if(order.length>48){ const all = order, step = all.length/48; order = Array.from({length:48}, (_,j) => { const a = Math.floor(j*step), b = Math.floor((j+1)*step); return [all[a][0], all.slice(a,b).reduce((v,q) => v+q[1], 0)]; }); }
      const seen9 = new Map(), done = new Map(), base = glow && dress(still('+'+n, M, 0), n, l), im = img[role], cell = files[role].cell, w = wide(role), h = cell ? w : Math.min(im.height, meta.height||w), some = Math.min(count,128);
      canvas2.width = M; canvas2.height = M*some; pen.imageSmoothingEnabled = w>M; pen.imageSmoothingQuality = 'high'; for(let k=0;k<some;k++) pen.drawImage(im, cell ? cell[0]*w : 0, cell ? cell[1]*w : k*h, w, h, 0, k*M, M, M); const strip = pen.getImageData(0,0,M,M*some).data;          // all of them at once: reading back is what takes long
      const look = k => { let px = seen9.get(k); if(!px){ px = strip.slice((k%some)*M*M*4,(k%some+1)*M*M*4); if(glow){ const top = px; px = base.slice(); for(let q=0;q<px.length;q+=4) if(top[q+3]>127) for(let c=0;c<4;c++) px[q+c] = top[q+c]; } else px = lava ? solid(px) : dress(px, n, l); seen9.set(k,px); } return px; };
      order.forEach(([k,len],j) => { const next = order[(j+1)%order.length][0], steps = meta.interpolate===true && next!==k ? Math.min(10, Math.max(1, Math.round(len/4))) : 1; for(let s=0;s<steps;s++){ const id = s ? k+'>'+next+':'+s+'/'+steps : ''+k; if(!done.has(id)){ const a = look(k); let px = a; if(s){ const b = look(next), f = s/steps; px = a.slice(); for(let q=0;q<px.length;q++) px[q] = a[q]+(b[q]-a[q])*f; } done.set(id,put(px)); } at.push(done.get(id)); t.push(len/steps); } });
      list.push({at,t});
    });
    const data = new Uint8Array(parts.length*M*M*4); parts.forEach((p,k) => data.set(p,k*M*M*4)); return {data, size:M, count:parts.length, list};
  })();
  for(const im of sheets.values()) im.close?.();
  return {film, more:{data:more,size:M,grid:1}, extra, blocks:{data,size:S,grid}, plants:{data:leafy,size:P,tall}, water, tones, skins, animals, things, sharp:N, count:main.length, kin};
}

function unfolded(im, {wide,parts,fine}, M, c, g){
  const k = im.width/wide, u = M/(fine ? 32 : 16); c.width = c.height = M; g.imageSmoothingEnabled = u<k; g.imageSmoothingQuality = 'high'; g.clearRect(0,0,M,M);
  for(const [sx,sy,w,h,x,y,o=0] of parts){ const W = o&1 ? h : w, H2 = o&1 ? w : h; g.save(); g.translate((x+W/2)*u,(y+H2/2)*u); g.rotate((o&3)*Math.PI/2); if(o&4) g.scale(-1,1); g.drawImage(im,sx*k,sy*k,w*k,h*k,-w/2*u,-h/2*u,w*u,h*u); g.restore(); }
  return g.getImageData(0,0,M,M).data;
}
function redye(px, c){                                                   // what is red there takes this colour
  const red = i => px[i+3]>99 && px[i]>2*Math.max(px[i+1],px[i+2]), tone = i => px[i]*.3+px[i+1]*.59+px[i+2]*.11; let sum = 0, n = 0; for(let i=0;i<px.length;i+=4) if(red(i)){ sum += tone(i); n++; }
  for(let i=0;i<px.length;i+=4) if(red(i)){ const t = Math.min(1.9, tone(i)*n/sum); for(let k=0;k<3;k++) px[i+k] = c[k]*t; } return px;
}

/* a chest is no block picture but an unfolded box: lid 14 x 5 x 14, below it 14 x 10 x 14, and a lock. Since 2019 (pack format 5) it lies upside down on its sheet */
function chestSide(im, side, M, format, c, g){
  const k = im.width/64, u = M/16, late = format>4; c.width = c.height = M; g.imageSmoothingEnabled = M<im.width/4; g.clearRect(0,0,M,M);
  const put = (sx,sy,w,h,x,y,H2=h) => { g.save(); g.translate((x+w/2)*u,(y+H2/2)*u); if(late && side!=='top') g.rotate(Math.PI); g.drawImage(im,sx*k,sy*k,w*k,h*k,-w/2*u,-H2/2*u,w*u,H2*u); g.restore(); };
  if(side==='top') put(late ? 28 : 14,0,14,14,1,1); else { const x = side==='front' ? late ? 42 : 14 : 0; put(x,33,14,10,1,6); put(x,14,14,5,1,2); if(side==='front') put(late ? 4 : 1,1,2,4,7,0,2); }
  return g.getImageData(0,0,M,M).data;
}

/* keep the chosen pack on this device, so it is there next time */
function packStore(mode, act){
  return new Promise((ok,no) => {
    const open = indexedDB.open('cbvr',1); open.onupgradeneeded = () => open.result.createObjectStore('pack'); open.onerror = () => no(open.error);
    open.onsuccess = () => { const db = open.result, t = db.transaction('pack',mode), r = act(t.objectStore('pack')); t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; };
  });
}
let opening = false;
const packSay = t => $('packMsg').textContent = t;
async function usePack(pack){
  const a = await buildPack(pack.files, pack.format); try{ showArt(a); }catch(e){ showArt(OWN); throw e; }
  drawIcons(); markBar(); dressMenu(); title.packed = title.t; dressBeasts(a, pack).catch(e => console.warn('animals', e)); dressSky(a, pack).catch(e => console.warn('sky', e));
  packHint = ''; $('sPack').textContent = pack.name;
  return a;
}
async function loadPack(file, id){                                         // id: its place on the shelf (packs.js)
  packSay('Opening the pack…'); await new Promise(r=>setTimeout(r,30));
  opening = true;                                        // the picture behind the menu stands still meanwhile, so opening goes faster
  try{
    const pack = await readPack(file); pack.id = id||''; const a = await usePack(pack), all = PACK_MAIN.length+KINDS.pics.length, got = a.count+(a.extra||0), missing = all-got;
    const kept = await keepPack(pack); packs.now = pack.id;
    packSay(!a.count ? (a.animals ? 'Loaded. This pack only changes the animals.' : 'The pictures in that pack do not fit the animals here.') : `Loaded at ${a.sharp} × ${a.sharp} pixels. ${missing ? got+' of '+all+' block textures came from the pack.'+(a.kin ? ' '+a.kin+' it does not know took the pattern of similar ones.' : '')+(missing>a.kin ? ' The rest keep the game\'s own look.' : '') : 'All '+got+' block textures came from the pack.'}${kept ? '' : ' This browser would not remember it for next time.'}`); packAnimals(a);
  }catch(e){ packSay(e.message || 'That pack could not be opened.'); }
  opening = false;
}
// say plainly where the animals' looks come from
function packAnimals(a){
  const from = k => a.skins[k]!==OWN.skins[k], has = k => k==='pig' ? from('pig0') : k==='sheep' ? from('sheep') || from('coat') : !!(a.dressed || {})[SKINS_FOR[k] || k+'0'], names = l => l.map(k => BEASTS[k].toLowerCase()).join(', '), yes = OUT.filter(has), no = OUT.filter(k => !has(k));
  $('packMsg').textContent += ' ' + (!no.length ? 'All animals wear the pack.' : !yes.length ? 'No animals in this pack, so they keep the game\'s own look.' : 'From the pack: '+names(yes)+'. Not in it: '+names(no)+'.');
}
const SKINS_FOR = {tropical_fish:'tropA', pufferfish:'puffer0'};
/* The other animals are dressed one after the other, after the blocks are there. A picture may be larger than the measurements in bodies.js, or, from an older version, lack its lower half */
const OLD_FORM = {horse:'horseOld', mark:'horseOld', donkey:'donkeyOld', mule:'donkeyOld', horseSaddle:'horseOldSaddle', donkeySaddle:'horseOldSaddle', muleSaddle:'horseOldSaddle'};       // unfolded in another way before version 1.13
async function dressBeasts(a, pack){
  const canvas3 = document.createElement('canvas'), pen = canvas3.getContext('2d',{willReadFrequently:true}), pics = new Map(), todo = []; a.dressed = {}; a.forms = {}; a.dressing = true;
  for(const k in HIDE_FILES){ const f = pack.files['hide:'+k]; if(!f || !SKIN_SHAPE[k]) continue; a.dressed[k] = 1; todo.push([k,f.png]); }
  // the horses of before 1.13 lie in the upper half of their picture, those of today fill the lower half
  const oldHorses = im => { canvas3.width = canvas3.height = 20; pen.drawImage(im,0,0,20,20); const px = pen.getImageData(0,14,20,5).data; let n = 0; for(let i=3;i<px.length;i+=4) if(px[i]>99) n++; return n<14; };
  // the bat of before 1.20.3 has a long body, whose sides reach further down in the picture than anything there today
  const oldBat = im => { canvas3.width = canvas3.height = 32; pen.drawImage(im,0,0,32,32); const px = pen.getImageData(1,13,9,2).data; let n = 0; for(let i=3;i<px.length;i+=4) if(px[i]>99) n++; return n>9; };
  let old = pack.format>0 && pack.format<4; const first = todo.find(([k]) => /^(horse|donkey|mule)\d/.test(k)); if(first){ const im = await createImageBitmap(new Blob([first[1]],{type:'image/png'})).catch(() => null); if(im){ old = oldHorses(im); im.close?.(); } }
  for(let i=0;i<todo.length;i+=8){                                       // eight pictures at a time are unpacked side by side
    const some = todo.slice(i,i+8); for(const [,png] of some) if(!pics.has(png)) pics.set(png, createImageBitmap(new Blob([png],{type:'image/png'})).catch(() => null)); for(const [,png] of some) pics.set(png, await pics.get(png)); if(art!==a && art!==OWN) return;
    for(const [k,png] of some){ const im = pics.get(png), kind = k.replace(/\d+$/,''); if(!im){ delete a.dressed[k]; continue; }
      let shape = SKIN_SHAPE[k]; if(old && OLD_FORM[kind]) shape = a.forms[k] = OLD_FORM[kind]; if(kind==='trunk' && !(pack.format>4)) shape = a.forms[k] = 'trunkOld'; if(kind==='rabbit' && im.width>=im.height*2) shape = a.forms[k] = 'rabbit'; if(kind==='bat' && oldBat(im)) shape = a.forms[k] = 'batOld'; if(kind==='magma_cube' && im.width>=im.height*2) shape = a.forms[k] = 'magmaOld';
      const plan = PLANS[shape], w = Math.min(im.width,256), h = Math.round(w*plan.h/plan.w), tall = Math.round(im.height*w/im.width); if(im.width<plan.w/2 || tall<h/2-1){ delete a.dressed[k]; delete a.forms[k]; continue; } canvas3.width = w; canvas3.height = h; pen.imageSmoothingEnabled = w<im.width; pen.clearRect(0,0,w,h); pen.drawImage(im,0,0,w,tall);
      a.skins[k] = {w, h, px:new Uint8Array(pen.getImageData(0,0,w,h).data)}; if(art===a && G.skins && G.skins[k]){ gl.deleteTexture(G.skins[k].tex); delete G.skins[k]; } }
  }
  for(const im of pics.values()) im?.close?.(); a.dressing = false; inkedOf = null; for(const k of OUT){ const id = eggOf(k); if(icons.has(id)) undrawn.add(id); } if(art===a) drawIcons();
}
// the pictures are kept first, then the whole pack as well if there is room: a later version of the game may need more of it.
// The zip is copied byte by byte, because a phone may lose the way back to the file that was picked
async function keepPack(pack){
  const put = q => packStore('readwrite', s=>s.put(q,'now')).then(()=>true, ()=>false), kept = await put({...pack, zip:null});
  if(kept && !pack.id && pack.zip && pack.zip.size<4e8) try{ await put({...pack, zip:new Blob([await pack.zip.arrayBuffer()])}); }catch(e){}
  return kept;
}
// the pack from last time. An older note is read again from the kept zip; if that fails its blocks still work, and the player is told
let packHint = '';
async function recallPack(){
  let pack = await packStore('readonly', s=>s.get('now')); if(!pack) return;
  if(pack.version!==packVersion()) try{ const zip = pack.zip || pack.id && await packStore('readonly', s=>s.get('zip:'+pack.id)); if(zip){ const again = await readPack(zip); again.name = pack.name; again.id = pack.id||''; pack = again; await keepPack(pack); } }catch(e){ console.warn('pack', e); }
  const a = await usePack(pack);
  if(pack.version===packVersion() || PACK_ANIMALS.some(r => pack.files[r])){ packSay(''); packAnimals(a); }
  else { packHint = 'Load your texture pack again: animals need it'; packSay('Load this pack once more: this older copy has no pictures for the pigs, the sheep and the newest blocks.'); tell(packHint, 9000); }
}
function dropPack(){
  showArt(OWN); drawIcons(); markBar(); dressMenu(); title.packed = title.t; $('sPack').textContent = "the game's own look"; packSay(''); packs.now = ''; drawPacks();
  packStore('readwrite', s=>s.delete('now')).catch(()=>{});
}
