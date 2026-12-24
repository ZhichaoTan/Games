/* Words for the photos: the page, the poses, the frames and the kept prints. */
(function () {
  'use strict';
  const T = TT.T;
  Object.assign(T.D, {
    ph_pose: ['姿势', 'Pose'], ph_place: ['场景', 'Place'], ph_pals: ['朋友', 'Friends'], ph_frame: ['相框', 'Frame'],
    po_mix: ['各摆各的', 'Mixed'], po_stand: ['站着', 'Stand'], po_sit: ['坐下', 'Sit'], po_lie: ['趴下', 'Lie down'], po_tilt: ['歪头', 'Tilt'], po_wave: ['招手', 'Wave'], po_happy: ['开心', 'Happy'],
    po_jump: ['跳起来', 'Jump'], po_run: ['奔跑', 'Run'], po_up: ['看天空', 'Look up'], po_dream: ['闭眼', 'Eyes shut'], po_sleep: ['睡觉', 'Sleep'], po_back: ['回头看', 'Look back'],
    fr_none: ['不用相框', 'No frame'], fr_card: ['白边', 'White'], fr_film: ['胶片', 'Film'], fr_stamp: ['邮票', 'Stamp'], fr_wood: ['木框', 'Wood'], fr_flags: ['小旗', 'Flags'], fr_winter: ['冬天', 'Winter'], fr_flowers: ['花朵', 'Flowers'], fr_cloth: ['格子布', 'Cloth'], fr_page: ['相册页', 'Scrapbook'],
    phNight: ['晚上', 'Night'], phLine: ['名字和日期', 'Names and date'], phShut: ['拍下来', 'Take the photo'], phOnly: ['只改{0}', 'Only {0}'],
    phHint: ['拖动转镜头，双指拉近', 'Drag to turn, pinch to zoom'], phHintM: ['拖动转镜头，滚轮拉近', 'Drag to turn, scroll to zoom'], phHintF: ['拖动画面，双指拉近', 'Drag to move, pinch to zoom'], phHintG: ['拖动画面，滚轮拉近', 'Drag to move, scroll to zoom'], phHint2: ['点一只动物，可以只改它的姿势', 'Tap an animal to change only its pose'],
    phMax: ['最多四只动物一起拍', 'Up to four animals in one photo'], phOne: ['照片里至少要有一只动物', 'Keep at least one animal in the photo'], phLock: ['集满“{0}”这一页徽章，就能用这个相框', 'Fill the badge page “{0}” to use this frame'],
    phLoad: ['正在布置场景', 'Setting the scene'], phNet: ['网络断了一下，请再点一次', 'The connection dropped. Please tap again.'], phFail: ['没有拍成，请再试一次', 'That did not work. Please try again.'],
    phNew: ['拍好了', 'Here it is'], phSave: ['保存或分享', 'Save or share'], phAgain: ['再拍一张', 'Take another'], phDel: ['删除', 'Delete'], phSure: ['再点一次就删除', 'Tap again to delete'], phHold: ['按住照片也可以保存。', 'You can also hold the photo to save it.'], phSaving: ['正在保存照片', 'Saving the photo'],
    phAlbum: ['我的照片', 'My photos'], phEmpty: ['还没有照片，去拍第一张吧。', 'No photos yet. Go and take the first one.'], phCount: ['{0} 张照片，最多留 {1} 张', '{0} photos, up to {1} are kept'],
    phFull: ['最多留 {0} 张，最早的一张已经删掉了', 'Only {0} photos are kept, so the oldest one is gone'], phNoBox: ['这个浏览器留不住照片，请马上保存。', 'This browser cannot keep photos. Save it now.'], phNoAll: ['这个浏览器留不住照片，拍完请马上保存。', 'This browser cannot keep photos. Please save each one right after you take it.'],
    phAsk: ['要删掉这张照片吗？', 'Delete this photo?'], phAskD: ['删掉以后就找不回来了。', 'It cannot be brought back.'], phKeep: ['留着', 'Keep it'], phBad: ['这张照片打不开了', 'This photo cannot be opened'],
  });
})();
