(function() {
  var style = getComputedStyle(document.documentElement);
  var accent = style.getPropertyValue('--accent').trim();
  var accent2 = style.getPropertyValue('--accent2').trim();
  var ink = style.getPropertyValue('--ink').trim();
  var muted = style.getPropertyValue('--muted').trim();
  var rule = style.getPropertyValue('--rule').trim();
  var bg2 = style.getPropertyValue('--bg2').trim();

  // --- Chart 1: 资源体积构成 ---
  var c1 = echarts.init(document.getElementById('chart-composition'), null, { renderer: 'svg' });
  c1.setOption({
    animation: false,
    tooltip: {
      trigger: 'item',
      appendToBody: true,
      formatter: function(p) { return p.name + '：' + p.value.toFixed(2) + ' MB（' + p.percent + '%）'; }
    },
    legend: {
      orient: 'vertical',
      right: 10,
      top: 'center',
      itemGap: 14,
      textStyle: { color: ink, fontSize: 13 },
      formatter: function(name) {
        var map = {
          '角色立绘 PNG（11 张）': 21.72,
          '场景背景 JPG（13 张）': 10.87,
          '标题 BGM（1 首）': 1.74,
          '场景 BGM（13 首）': 1.51,
          '加载页背景': 0.75,
          '剧本数据（37 个）': 0.03
        };
        return name + '  ' + map[name].toFixed(2) + ' MB';
      }
    },
    series: [{
      type: 'pie',
      radius: ['42%', '68%'],
      center: ['36%', '50%'],
      label: {
        color: ink,
        fontSize: 12.5,
        formatter: '{b}\n{d}%'
      },
      labelLine: { lineStyle: { color: muted } },
      itemStyle: { borderColor: bg2, borderWidth: 2 },
      data: [
        { value: 21.72, name: '角色立绘 PNG（11 张）', itemStyle: { color: accent } },
        { value: 10.87, name: '场景背景 JPG（13 张）', itemStyle: { color: accent2 } },
        { value: 1.74, name: '标题 BGM（1 首）', itemStyle: { color: muted } },
        { value: 1.51, name: '场景 BGM（13 首）', itemStyle: { color: accent + '99' } },
        { value: 0.75, name: '加载页背景', itemStyle: { color: accent2 + '99' } },
        { value: 0.03, name: '剧本数据（37 个）', itemStyle: { color: rule } }
      ]
    }]
  });
  window.addEventListener('resize', function() { c1.resize(); });

  // --- Chart 2: 三种情形 vs 微信红线 ---
  var c2 = echarts.init(document.getElementById('chart-limits'), null, { renderer: 'svg' });
  var mainPkg = [38.0, 3.9, 0.8];
  var subPkg = [0, 34.1, 17.0];
  var names = ['A. 维持当前配置', 'B. 仅改分包不压缩', 'C. 分包 + 资源压缩'];
  c2.setOption({
    animation: false,
    tooltip: {
      trigger: 'axis',
      appendToBody: true,
      axisPointer: { type: 'shadow' },
      formatter: function(items) {
        var i = items[0].dataIndex;
        var total = mainPkg[i] + subPkg[i];
        return '<b>' + names[i] + '</b><br/>主包：' + mainPkg[i].toFixed(1) + ' MB<br/>分包：' + subPkg[i].toFixed(1) + ' MB<br/>总包：' + total.toFixed(1) + ' MB';
      }
    },
    legend: {
      top: 0,
      textStyle: { color: ink, fontSize: 13 },
      data: ['主包', '微信分包']
    },
    grid: { left: 130, right: 60, top: 46, bottom: 56 },
    xAxis: {
      type: 'value',
      name: 'MB',
      nameTextStyle: { color: muted },
      axisLabel: { color: muted, fontFamily: 'JetBrainsMono, monospace' },
      splitLine: { lineStyle: { color: rule, type: 'dashed' } },
      axisLine: { show: false }
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: names,
      axisLabel: { color: ink, fontSize: 13.5, fontWeight: 600 },
      axisLine: { lineStyle: { color: rule } },
      axisTick: { show: false }
    },
    series: [
      {
        name: '主包',
        type: 'bar',
        stack: 'pkg',
        barWidth: 34,
        itemStyle: { color: accent },
        label: {
          show: true,
          position: 'inside',
          color: '#F4EAD4',
          fontFamily: 'JetBrainsMono, monospace',
          fontSize: 12,
          formatter: function(p) { return p.value > 2 ? p.value.toFixed(1) : ''; }
        },
        data: mainPkg,
        markLine: {
          symbol: 'none',
          silent: true,
          lineStyle: { color: accent, type: 'dashed', width: 2 },
          label: {
            position: 'insideEndTop',
            formatter: '主包上限 4 MB',
            color: accent,
            fontSize: 12,
            fontWeight: 700
          },
          data: [{ xAxis: 4 }]
        }
      },
      {
        name: '微信分包',
        type: 'bar',
        stack: 'pkg',
        barWidth: 34,
        itemStyle: { color: accent2 },
        label: {
          show: true,
          position: 'inside',
          color: '#F4EAD4',
          fontFamily: 'JetBrainsMono, monospace',
          fontSize: 12,
          formatter: function(p) { return p.value > 3 ? p.value.toFixed(1) : ''; }
        },
        data: subPkg,
        markLine: {
          symbol: 'none',
          silent: true,
          lineStyle: { color: accent2, type: 'dashed', width: 2 },
          label: {
            position: 'insideEndBottom',
            formatter: '总包上限 30 MB',
            color: accent2,
            fontSize: 12,
            fontWeight: 700
          },
          data: [{ xAxis: 30 }]
        }
      }
    ]
  });
  window.addEventListener('resize', function() { c2.resize(); });
})();
