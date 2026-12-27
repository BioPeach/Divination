/* Historical Chinese texts, traditional poems and original modern readings. See yiData.js. */
(() => {
  'use strict';
  const registry = (window.METHODS ||= {});
  const { rows, lots } = window.YI_DATA;
  const order = [0, 1, 2, 3, 4, 5];
  const byMask = new Map(rows.map(r => [r[1], r]));
  const tri = '坤震坎兑艮离巽乾';
  const element = '地雷水泽山火风天';
  const kind = { 6: '老阴', 7: '少阳', 8: '少阴', 9: '老阳' };
  const positions = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
  const datum = (form, name) => form.elements.namedItem(name);
  const field = (form, name) => (datum(form, name)?.value ?? '').trim();
  const fail = message => { throw new Error(message); };
  const validLines = s => typeof s === 'string' && /^[6-9]{6}$/.test(s);
  const validLot = n => Number.isInteger(n) && n > 0 && n <= 60;
  const heading = r => r[r.length - 2];
  const shortName = r => `第 ${rows.indexOf(r)+1} 卦 · ${r[0]}`;
  const stack = r => `${tri[r[1] >> 3]}上${tri[r[1] & 7]}下`;
  const lineName = (r, i) => r[3 + i].split('，')[0];
  const selected = yes => yes ? ' selected' : '';
  const hidden = yes => yes ? ' hidden' : '';
  function randomByte() {
    if (!window.crypto?.getRandomValues) fail('此处无法随机抽取，请改用手动录入。');
    return window.crypto.getRandomValues(new Uint8Array(1))[0];
  }
  // Each toss represents three independent fair coins. Text side 2, back 3.
  function toss() {
    const x = randomByte();
    const coins = [0,1,2].map(i => x >> i & 1);
    return { value: 6 + coins[0] + coins[1] + coins[2], coins };
  }
  function draw() {
    let x;
    do { x = randomByte(); } while (x >= 240);
    return 1 + x % 60;
  }

  function form(v = {}) {
    const saved = validLines(v?.lines) ? v.lines : '';
    return `<label>起卦方式<select name="yiMode">
      <option value="auto">自动投掷六次</option><option value="step">亲手逐次投掷</option>
      <option value="manual"${selected(saved)}>手动录入六爻</option>
    </select></label>
    <label class="yi-manual"${hidden(!saved)}>六次点数 · 从初爻到上爻
      <input name="yiLines" type="text" inputmode="numeric" autocomplete="off" maxlength="20" value="${saved}" placeholder="例如 789678">
      <small>第一次在最下方。按投掷顺序填入六个数字，空格可省略。</small>
    </label>
    <div class="yi-step" hidden>
      <input type="hidden" name="yiStep">
      <div class="yi-hand" aria-hidden="true"><span>字</span><span>背</span><span>字</span></div>
      <div class="yi-track" aria-live="polite">从初爻开始，投掷三枚铜钱。</div>
      <div class="yi-actions"><button type="button" class="yi-cast">投第 1 次</button>
        <button type="button" class="yi-reset" disabled>重新投掷</button></div>
    </div>
    <small class="yi-help">每枚铜钱字面记 2，背面记 3。每次相加得 6、7、8 或 9。6 为老阴，9 为老阳，遇到这两种就变爻。7 为少阳，8 为少阴，都不变。</small>`;
  }
  function mount(form) {
    const mode = datum(form, 'yiMode'), step = datum(form, 'yiStep');
    const button = form.querySelector('.yi-cast'), reset = form.querySelector('.yi-reset');
    const hand = form.querySelectorAll('.yi-hand span');
    const feedback = form.querySelector('.yi-track');
    function update() {
      const n = step.value.length;
      button.disabled = n === 6;
      reset.disabled = !n;
      button.textContent = n === 6 ? '六爻已齐' : '投第 ' + (n + 1) + ' 次';
      feedback.textContent = n ? `${n}/6 · ${[...step.value].map(c => c + kind[c]).join('　')}${n === 6 ? '。点击下方「起卦」查看。' : ''}` : '从初爻开始，投掷三枚铜钱。';
      const err = form.querySelector('[role="alert"]');
      if (err) err.textContent = '';
    }
    const show = () => {
      form.querySelector('.yi-manual').hidden = mode.value !== 'manual';
      form.querySelector('.yi-step').hidden = mode.value !== 'step';
      update();
    };
    mode.addEventListener('change', show);
    button.addEventListener('click', () => {
      if (step.value.length >= 6) return;
      try {
        const { coins, value } = toss();
        hand.forEach((c, i) => { c.textContent = coins[i] ? '背' : '字'; });
        step.value += value;
        update();
      } catch (e) { feedback.textContent = e.message; }
    });
    reset.addEventListener('click', () => {
      step.value = '';
      hand.forEach((c,i) => { c.textContent = i === 1 ? '背' : '字'; });
      update();
    });
    show();
  }
  function read(form) {
    if (!field(form, 'question')) fail('先写下这次想问的具体事情。');
    const mode = field(form, 'yiMode');
    if (!['manual', 'step', 'auto'].includes(mode)) fail('请选择起卦方式。');
    const lines = mode === 'auto' ? order.map(() => toss().value).join('') :
      field(form, mode === 'step' ? 'yiStep' : 'yiLines').replace(/[\s,，、]/g, '');
    if (!validLines(lines)) fail(mode === 'step' ? '请先完成六次投掷。' : '请从下往上输入六个数字，每个数字只能是 6、7、8 或 9。');
    return { lines };
  }
  function figure(a, b, lines) {
    const changing = a !== b;
    const bar = (r, i, x) => `<path d="M${x} 0${(r[1] >> i) & 1 ? 'h102' : 'h44m14 0h44'}" stroke="currentColor" stroke-width="10"/>`;
    const row = i => {
      const change = lines[i] === '6' || lines[i] === '9';
      return `<g transform="translate(0 ${264-i*36})"${change ? ' class="yi-change"' : ''}>
        <text x="28" y="6">${lineName(a,i)}</text>${bar(a,i,59)}
        ${changing ? `<text x="197" y="6">${lines[i]}${change ? ' 变' : ' 静'}</text>${bar(b,i,233)}<text x="364" y="6">${lineName(b,i)}</text>` :
        `<text x="213" y="6">${lines[i]} ${kind[lines[i]]}</text>`}</g>`;
    };
    const caption = (r,label,x) => `<text x="${x}" y="28" font-size="21">${label} · ${r[0]}</text><text class="yi-dim" x="${x}" y="55">${stack(r)}</text>`;
    return `<svg class="yi-chart" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${changing ? 394 : 264} 297" role="img" aria-label="${a[0]}卦${changing ? '变'+b[0]+'卦' : '，六爻皆静'}。从下到上${lines}">
      ${caption(a,'本卦',110)}${changing ? caption(b,'之卦',284) : ''}
      ${order.map(row).join('')}</svg>`;
  }

  // A simplified reading of 朱熹《易学启蒙·考变占》. The three-change case
  // compares both judgments without the subdivisions of the original table.
  function focus(a,b,changing) {
    const still = order.filter(i => !changing.includes(i));
    switch (changing.length) {
      case 0: return [a, [], '六爻皆静，读本卦卦辞'];
      case 1: return [a, changing, '一爻动，读本卦的动爻'];
      case 2: return [a, [...changing].reverse(), '两爻动，读本卦两条动爻，以位置较高的一爻为主'];
      case 3: return [a, [], '三爻动，本卦与之卦的卦辞对读'];
      case 4: return [b, still, '四爻动，读之卦两条未变的爻，以较低者为主'];
      case 5: return [b, still, '五爻动，读之卦唯一未变的爻'];
      case 6: return a === rows[0] || a === rows[1]
        ? [a, [6], '六爻皆动，读' + a[0] + '卦的' + lineName(a,6)]
        : [b, [], '六爻皆动，读之卦卦辞'];
    }
  }
  const shifts = [
    '地能容纳，可以看看还有多少余地，谁愿意承接这份责任',
    '雷声催动，最先出现的信号值得留意，也要给回应留点时间',
    '水行低处，先弄清难处有多深，再选能保持脚下平稳的路',
    '泽水相通，人愿意开口，彼此才有交换意见的机会',
    '山使脚步停下来，适合确认走到哪里就可以歇一歇',
    '火照见细节，看看什么已经清楚，又靠什么才能持续发光',
    '风能进入细隙，细小而反复的行动会一点点改变周围',
    '天行不息，发挥主动之前要想清楚，怎样的节奏能够维持'
  ];
  function transition(a,b) {
    const lo = a[1] & 7, hi = a[1] >> 3, nextLo = b[1] & 7, nextHi = b[1] >> 3;
    const both = lo === hi;
    const name = i => tri[i] + '（' + element[i] + '）';
    if (a === b) return `上下两卦都没有变动。${both ? name(lo)+'在上下两处重现。' : '从下卦'+name(lo)+'读到上卦'+name(hi)+'。'}${shifts[lo]}。${both ? '同样的意象出现两次，可以找找这件事里反复发生的情形。' : shifts[hi]+'。'}六爻皆静，只表示这次没有变爻。实际情况一旦有了新消息，仍应更新判断。`;
    if (lo === nextLo) return `下卦仍是${name(lo)}，上卦从${name(hi)}变成${name(nextHi)}。可以先把已经能做到的部分保留下来，再看外在条件发生变化后该怎样回应。${shifts[nextHi]}。`;
    if (hi === nextHi) return `上卦仍是${name(hi)}，变化集中在下卦，由${name(lo)}转为${name(nextLo)}。试着先从自己能够调整的一步着手。${shifts[nextLo]}。`;
    return `下卦由${name(lo)}转为${name(nextLo)}，上卦由${name(hi)}转为${name(nextHi)}。把变化分开来看，${shifts[nextLo]}。${nextLo === nextHi ? '同一意象在内外重现，可以看看自己的做法和周围的条件能否相互配合。' : shifts[nextHi]+'。'}`;
  }
  // Use the question only to choose a reflection. No user text enters markup.
  function reflect(value) {
    if (typeof value !== 'string') return '';
    const q = value.slice(0,300);
    if (/学习|学业|考试|考研|升学|复习|答辩|课程|论文|求学|留学|读博/.test(q))
      return '放到学习中，不妨翻出最近一次练习或反馈。找一个过去卡住的地方再试一次，看看现在能否独自说清思路，又在哪一步仍需要请教。';
    if (/求职|面试|入职|转岗|换工作|跳槽|录用|离职|辞职|转行|offer/i.test(q))
      return '谈到工作的去留，先把已经确认的岗位条件和自己期待的日常分开。挑出最看重的一项，向真正做过这份工作的人问问，普通的一天会怎样度过。';
    if (/感情|复合|恋|婚|喜欢|对象|分手|挽回|伴侣|暧昧|桃花|关系|和他|和她/.test(q))
      return '放在两个人的相处里，可以回想最近一次交谈。对方明确说了哪些话，后来又怎样做？留出一处自己还不确定的地方，等下一次有机会时直接听听对方的意思。';
    if (/合作|工作|事业|团队|创业|项目|同事|客户|公司/.test(q))
      return '回到眼下的工作，可以请参与的人各自说一遍，下一次碰面时希望看见什么成果。彼此说法里最不一样的地方，往往正是现在值得先确认的事。';
    if (/家庭|家人|父母|孩子|亲子|爸|妈/.test(q))
      return '家人之间常有一些沿用很久、却没有商量过的分工。留意最近一次谁先伸手帮忙，谁一直没有机会开口，把这件小事当成下一次商量的起点。';
    return '';
  }
  function result(v) {
    if (!validLines(v?.lines)) fail('六爻记录应为六个从 6 到 9 的数字。');
    const lines = v.lines;
    const initial = order.reduce((m,i) => m | ((Number(lines[i]) & 1) << i), 0);
    const moves = order.filter(i => lines[i] === '6' || lines[i] === '9');
    const a = byMask.get(initial), b = byMask.get(moves.reduce((m,i) => m ^ (1 << i), initial));
    const [src,indices,rule] = focus(a,b,moves);
    const [theme,about,advice,ask] = heading(a);
    const [turn,then,act,check] = heading(b);
    const target = indices.length ? ' · ' + src[0] + '卦' + indices.map(i => lineName(src,i)).join('、') : '';
    const facts = [
      `本卦　${shortName(a)} · ${stack(a)} · ${theme}`,
      `自下而上　${lines.split('').join(' ')}　${moves.length ? moves.map(i => lineName(a,i)).join('、')+'动' : '无动爻'}`,
      ...(moves.length ? [`之卦　${shortName(b)} · ${stack(b)} · ${turn}`] : []),
      rule + target
    ];
    const paragraphs = [`${a[0]}卦的卦辞是「${a[2]}」${about}。${moves.length > 3 ? '这层意思交代了起点。'+rule+'。' : advice+'。'}`];
    if (indices[0] === 6) {
      paragraphs.push(src[9].slice(0,2) + '为六爻全变另留了一句「' + src[9] + '」' +
        (src === rows[0] ? '群龙都在，却没有谁非得站到最前面。力量已经充分展开，可以试试让不同的人轮流担起适合自己的部分，把发起的空间也交给别人。' :
        '所有阴爻转成阳爻，提醒仍落在长久守正。即使开始主动做决定，也要记得过去愿意承接这份责任的缘由，想清哪些承诺仍应继续。'));
    } else if (indices.length) {
      const gloss = i => `「${src[3+i]}」${src.at(-1)[i]}。`;
      const i = indices[0];
      paragraphs.push(`这次可以把注意力放在${src === a ? '本卦' : '之卦'}的${positions[i]}。${gloss(i)}` +
        (indices.length === 2 ? `再用${lineName(src,indices[1])}补看同一件事。${gloss(indices[1])}` : ''));
    }
    paragraphs.push(transition(a,b));
    if (moves.length) paragraphs.push(`${b[0]}卦的卦辞说「${b[2]}」${then}。${act}。`);
    paragraphs.push(moves.length ? `把「${theme}」和「${turn}」放回这次的问题里，不妨先问自己，${ask}？等你迈出下一步，再回头看，${check}？` :
      `回到眼前的处境，可以给自己留一个具体的问题。${ask}？先用一件实际发生的事来回答，等下次情况有变化时再看看答案有没有不同。`);
    if (reflect(v.question)) paragraphs.splice(-1, 0, reflect(v.question));
    return { title: a[0] + '卦' + (moves.length ? ' 之 ' + b[0] + '卦' : ' · 六爻皆静'), facts,
      visual: figure(a,b,lines), paragraphs, footer: '经文录自《周易》古经。三钱法参照《卜筮正宗》，取辞参考朱熹《易学启蒙·考变占》的简化读法，三爻动时并读两卦。白话为本应用的现代引申，之卦表示可供观察的变化。' };
  }
  function lotForm(v = {}) {
    const saved = validLot(v?.number) ? v.number : '';
    return `<label>取签方式<select name="lotMode"><option value="auto">从六十支中抽一支</option><option value="manual"${selected(saved)}>输入已有签号</option></select></label>
      <label class="yi-lot-number"${hidden(!saved)}>签号 · 1 至 60<input name="lotNumber" inputmode="numeric" maxlength="2" placeholder="例如 14" value="${saved}"></label>
      <small>采用六十甲子签序。不同庙宇的签本和签号可能有别，请核对签诗首句。</small>`;
  }
  function lotMount(form) {
    const mode = datum(form,'lotMode');
    const update = () => { form.querySelector('.yi-lot-number').hidden = mode.value !== 'manual'; };
    mode.addEventListener('change', update);
    update();
  }
  function lotRead(form) {
    const mode = field(form,'lotMode');
    if (mode === 'auto') return { number: draw() };
    const s = field(form,'lotNumber');
    if (mode !== 'manual' || !/^\d{1,2}$/.test(s) || !validLot(Number(s))) fail('请填入 1 至 60 之间的整数签号。');
    return { number: Number(s) };
  }
  function lotResult(v) {
    if (!validLot(v?.number)) fail('签号应为 1 至 60 的整数。');
    const n = v.number;
    const [stem,a,b,c,d,[theme,meaning,action,question],story,turn] = lots[n - 1];
    const poem = `${a}，${b}。${c}，${d}。`;
    // Only built-in, fixed strings and a validated integer are inserted in the SVG.
    const visual = `<svg xmlns="http://www.w3.org/2000/svg" class="yi-scroll" viewBox="0 0 340 292" role="img" aria-label="第${n}签，${stem}。${poem}">
      <g fill="none" stroke="currentColor"><rect x="10" y="10" width="320" height="272" rx="3"/><path d="M30 16H310Q310 30 324 30V262Q310 262 310 276H30Q30 262 16 262V30Q30 30 30 16Z"/>
      <path d="M250 31V261 M75 31V261 M133 31V261 M191 31V261" opacity=".33"/></g>
      <text x="285" y="57" font-size="15">第</text><text x="285" y="87" font-size="24">${n}</text><text x="285" y="115" font-size="16">签</text>
      <g fill="#a03528"><rect x="269" y="185" width="32" height="62" rx="4"/></g>
      <text x="285" y="210" font-size="20" style="fill:#fff3d2">${stem[0]}</text><text x="285" y="235" font-size="20" style="fill:#fff3d2">${stem[1]}</text>
      ${[a,b,c,d].map((line,i)=>[...line].map((letter,j)=>`<text x="${221-58*i}" y="${54+33*j}" font-size="22">${letter}</text>`).join('')).join('')}</svg>`;
    const facts = [`第 ${n} 签 · ${stem} · ${theme}`, poem, '民间签题举例 · 《' + story + '》'];
    const paragraphs = [
      `「${a}，${b}。」${meaning}。`,
      `「${c}，${d}。」${turn}`,
      `${action}。${reflect(v.question)}`,
      `${question}？给自己留一件看得见的小事作参照，过些日子再看看，实际发生的变化和当初的期待有哪些相合。`
    ];
    return { title: stem + ' · ' + theme, facts, visual, paragraphs,
      footer: '签诗据新丰池和宫本，干支参校顺兴太子宫。签题取自《天上圣母六十甲子签》所载民间旧题，随版本而异。白话为现代解读。抽签仅模拟取签，不含庙宇仪式。' };
  }
  registry.yi = { form, mount, read, result };
  registry.lots = { form: lotForm, mount: lotMount, read: lotRead, result: lotResult };
})();
