var canvas;
var gl;
var vPosition;
var u_transMat;
var u_FragColor;
var redraw = false; // 是否处于鼠标拖动中
var colors = [
        [1.0, 0.843, 0.0, 1.0], //金黄色
        [1.0, 0.647, 0.0, 1.0], //橙色
        [0.824, 0.412, 0.118, 1.0], //巧克力色
        [0.0, 0.0, 0.0, 1.0] //黑色
    ];
var Tx = 0.0;
var Ty = 0.0;
var Tz = 0.0;//偏移量
var x = 0.0;
var y = 0.0;//拖动的初始位置
var head_if = true;//是否拖动头
var mouth_if = true;//是否拖动嘴
var eye_if = true;//是否拖动眼睛
var body_if = true;//是否拖动身体
var footL_if = false, footR_if = false;//脚
var jump_if = false;//是否跳跃

var facing = -1;//初始头朝左

var keepX_eye = 0.0;
var keepY_eye = 0.0;

var keepX_head = 0.0;
var keepY_head = 0.0;

var keepX_mouth = 0.0;
var keepY_mouth = 0.0;

var keepX_body = 0.0;
var keepY_body = 0.0;

var keepX_footL = 0.0, keepY_footL = 0.0;
var keepX_footR = 0.0, keepY_footR = 0.0;

// 键位状态 & 速度
var keyState = { left:false, right:false, up:false, down:false };
var moveSpeed = 0.01;  // 每帧位移（可微调 0.006~0.02）
var lastTime = 0;      // 用于帧时间修正（可留可去）

// 跳跃状态与参数
var isJumping = false;  // 是否正在跳
var jumpVy = 0;         // 竖直速度
var jumpY = 0;          // 相对地面的累计位移（用于落地判定）

// 可调参数：数值单位是“每秒”
var JUMP_V0 = 1;      // 起跳初速度（调高跳更高）
var GRAVITY = 1.8;      // 重力加速度（调大下落更快）



// 画圆
// 半径r 面数m 度数c
function getCircleVertex(r, m, c) {
    var arr = [];
    var addAng = c / m;
    var angle = 0;
    for (var i = 0; i < m; i++) {
        arr.push(Math.sin(Math.PI / 180 * angle) * r, Math.cos(Math.PI / 180 * angle) * r, 0, 1.0);
        arr.push(0.0, 0.0, 0.0, 1.0);// 圆心
        angle = angle + addAng;
        arr.push(Math.sin(Math.PI / 180 * angle) * r, Math.cos(Math.PI / 180 * angle) * r, 0, 1.0);
    }
    return arr;
	}


window.onload = function init () {
    canvas = document.getElementById( "gl-canvas" );

    gl = WebGLUtils.setupWebGL( canvas );
    if ( !gl ) { alert( "WebGL isn't available" ); }
	
	//菜单的功能
	var m = document.getElementById("mymenu");
    m.addEventListener("click", function() {
        cindex = m.selectedIndex;
	    switch(cindex) {
			case 0:
			    head_if = true;
			    mouth_if = true;
			    eye_if = true;
                body_if = true;
                footL_if=true; 
                footR_if=true;
				break;
			case 1:
		        head_if = true;
		        mouth_if = false;
		        eye_if = false;
                body_if = false;
                footL_if=false; 
                footR_if=false;
				break;
			case 2:
		        head_if = false;
		        mouth_if = false;
		        eye_if = true;
                body_if = false;
                footL_if=false; 
                footR_if=false;
				break;
			case 3:
		        head_if = false;
		        mouth_if = true;
		        eye_if = false;
                body_if = false;
                footL_if=false; 
                footR_if=false;
				break;
            case 4:
		        head_if = false;
		        mouth_if = false;
		        eye_if = false;
                body_if = true;
                footL_if=false; 
                footR_if=false;
				break; 
            case 5:
                head_if = false;
		        mouth_if = false;
		        eye_if = false;
                body_if = false;
                footL_if=true; 
                footR_if=false;
                break;
            case 6:
                head_if = false;
		        mouth_if = false;
		        eye_if = false;
                body_if = false;
                footL_if=false; 
                footR_if=true;
                break;
	    }
    });
	
	//检测鼠标的拖动
	canvas.addEventListener("mousedown", function(event){
	  if(!redraw) {
		redraw = true;
	    x = event.clientX;
		y = event.clientY;//第一次点击的位置
	  }
    });
    canvas.addEventListener("mouseup", function(event){
      redraw = false;
    });
	canvas.addEventListener("mousemove", function(event){
        if(redraw) {
          var dx = event.clientX - x;
		  var dy = event.clientY - y;//比初次点击移动了多少
		  x = event.clientX;
		  y = event.clientY;

		  Tx += 2*dx/canvas.width;
		  Ty -= 2*dy/canvas.height;//换算成偏移量

		  if(eye_if)
		  {
			  keepX_eye = Tx;
			  keepY_eye = Ty;
		  }
		  if(mouth_if)
		  {
			  keepX_mouth = Tx;
			  keepY_mouth = Ty;
		  }
		  if(head_if)
		  {
			  keepX_head = Tx;
			  keepY_head = Ty;
		  }
          if(body_if)
          {
            keepX_body = Tx; 
            keepY_body = Ty;
          }
          if (footL_if) { keepX_footL = Tx; keepY_footL = Ty; }
          if (footR_if) { keepX_footR = Tx; keepY_footR = Ty; }


      }
    });
	
	    canvas.addEventListener("mouseup", () => {
        isDragging = false;
    });

    // 键盘控制功能
    document.addEventListener("keydown", (e) => {
  switch (e.key) {
    case "ArrowRight": keyState.right = true; facing = +1; break;
    case "ArrowLeft":  keyState.left  = true; facing = -1; break;
    case "ArrowUp":    keyState.up    = true; break;
    case "ArrowDown":  keyState.down  = true; break;
    case "Space":
    case " ":
    case "Spacebar":
      if (!isJumping) {        // 只在未起跳时响应
        isJumping = true;
        jumpVy = JUMP_V0;
        // jumpY 保持当前值（通常为 0），用于落地判定
      }
    break;

    default: return;
  }
  // 防止方向键滚动页面
  e.preventDefault();
});

document.addEventListener("keyup", (e) => {
  switch (e.key) {
    case "ArrowRight": keyState.right = false; break;
    case "ArrowLeft":  keyState.left  = false; break;
    case "ArrowUp":    keyState.up    = false; break;
    case "ArrowDown":  keyState.down  = false; break;
    default: return;
  }
  e.preventDefault();
});

	
    // 设置窗口大小
    gl.viewport( 0, 0, canvas.width, canvas.height );
    gl.clearColor( 1.0, 1.0, 1.0, 1.0 );

    // 初始化着色器
    var program = initShaders( gl, "vertex-shader", "fragment-shader" );
    gl.useProgram( program );

    // 获取vPosition变量的存储位置
    vPosition = gl.getAttribLocation(program, "vPosition");
    if (vPosition < 0) {
        console.log('Failed to get the storage location of vPosition');
        return;
    }

    // 获取u_transMat变量的存储位置
    u_transMat = gl.getUniformLocation(program, "u_transMat");
    if (u_transMat < 0) {
        console.log('Failed to get the storage location of u_transMat');
        return;
    }

    // 获取u_FragColor变量的存储位置
    u_FragColor = gl.getUniformLocation(program, 'u_FragColor');
    if (!u_FragColor) {
        console.log('Failed to get the storage location of u_FragColor');
        return;
    }

    render();	
};


function render() {
	gl.clear( gl.COLOR_BUFFER_BIT );
	
    // 画鸡嘴（三角形）
    var vertices = [
    -0.38, -0.04, 0.0, 1.0,
    -0.41,  -0.08, 0.0, 1.0,
    -0.36,  -0.08, 0.0, 1.0
    ];

    // 根据朝向决定 X 轴缩放：facing=+1(向右) 时，sx=-1 把嘴巴镜像到右侧
    var sxMouth = (facing === +1) ? -1.0 : 1.0;

    var mat4 = new Float32Array([
    sxMouth+0.24, 0.0,    0.0, 0.0,   // ← X 轴缩放
    0.0,     1.0,    0.0, 0.0,
    0.0,     0.0,    1.0, 0.0,
    keepX_mouth, keepY_mouth, 0.0, 1.0  // 平移照旧
    ]);
        
        var buffer = gl.createBuffer(); // 为顶点创建的缓存
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer); // 绑定缓冲区
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
        gl.vertexAttribPointer(vPosition, 4, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(vPosition);

        gl.uniform4f(u_FragColor, colors[1][0], colors[1][1], colors[1][2], colors[1][3]);
        gl.uniformMatrix4fv(u_transMat, false, mat4);

        gl.clear(gl.COLOR_BUFFER_BIT);

        
    // === 每帧根据按键状态做连续位移 ===
    var now = performance.now();
    if (lastTime === 0) lastTime = now;
    var dt = (now - lastTime) / 1000;   // 秒
    lastTime = now;

    // 按帧率做一点点时间修正，让速度在不同机器更一致
    var v = moveSpeed * (dt * 60);  // 以 60fps 为基准

    if (keyState.right) {
    keepX_eye += v; keepX_mouth += v; keepX_head += v; keepX_body += v;
    keepX_footL += v; keepX_footR += v;
    }
    if (keyState.left) {
    keepX_eye -= v; keepX_mouth -= v; keepX_head -= v; keepX_body -= v;
    keepX_footL -= v; keepX_footR -= v;
    }
    if (keyState.up) {
    keepY_eye += v; keepY_mouth += v; keepY_head += v; keepY_body += v;
    keepY_footL += v; keepY_footR += v;
    }
    if (keyState.down) {
    keepY_eye -= v; keepY_mouth -= v; keepY_head -= v; keepY_body -= v;
    keepY_footL -= v; keepY_footR -= v;
    }

    // === 跳跃物理：每帧更新 ===
    if (isJumping) {
    // 速度随重力衰减
    jumpVy -= GRAVITY * dt;

    // 本帧位移增量
    var dy = jumpVy * dt;

    // 累计位移（用于检测是否回到地面）
    jumpY += dy;

    // 把本帧的位移增量加到所有部件（整体一起跳）
    keepY_eye   += dy;
    keepY_mouth += dy;
    keepY_head  += dy;
    keepY_body  += dy;
    keepY_footL += dy;
    keepY_footR += dy;

    // 落地检测：回到/穿过地面（0）
    if (jumpY <= 0) {
        // 纠正到恰好地面高度，避免穿模
        var correction = -jumpY;
        keepY_eye   += correction;
        keepY_mouth += correction;
        keepY_head  += correction;
        keepY_body  += correction;
        keepY_footL += correction;
        keepY_footR += correction;

        // 重置状态
        jumpY = 0;
        jumpVy = 0;
        isJumping = false;
    }
    } 



    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 画鸡头（圆）
    var ms = 180; // 组成圆的划分三角形个数
    var vertices = getCircleVertex(0.1, ms, 360);

	var mat4 = new Float32Array([
        1.0, 0.0, 0.0, 0.0,
        0.0, 1.0, 0.0, 0.0,
        0.0, 0.0, 1.0, 0.0,
        keepX_head+0.3*facing-0.1, keepY_head, 0.0, 1.0
    ]);
	
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW); // 向缓冲区写入顶点数据
    gl.vertexAttribPointer(vPosition, 4, gl.FLOAT, false, 0, 0);
    gl.uniform4f(u_FragColor, colors[0][0], colors[0][1], colors[0][2], colors[0][3]);
    gl.uniformMatrix4fv(u_transMat, false, mat4);
    gl.drawArrays(gl.TRIANGLES, 0, ms*3);

    // 画鸡眼睛（圆）
    var vertices = getCircleVertex(0.01, ms, 360);
	
	var mat4 = new Float32Array([
        1.0, 0.0, 0.0, 0.0,
        0.0, 1.0, 0.0, 0.0,
        0.0, 0.0, 1.0, 0.0,
        keepX_eye+facing*0.35-0.1, keepY_eye-0.015, 0.0, 1.0
    ]);

    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW); // 向缓冲区写入顶点数据
    gl.vertexAttribPointer(vPosition, 4, gl.FLOAT, false, 0, 0);
    gl.uniform4f(u_FragColor, colors[3][0], colors[3][1], colors[3][2], colors[3][3]);
    gl.uniformMatrix4fv(u_transMat, false, mat4);
    gl.drawArrays(gl.TRIANGLES, 0, ms*3);
	
    //画鸡身体
    var bodySegments = 180;
    var bodyVertices = getCircleVertex(0.14, bodySegments, 360);

    // 椭圆通过非均匀缩放实现：sx != sy
    // 下面给一个示例：x 方向更长（sx=1.6），y 方向扁一点（sy=1.2）
    // 同时在基础位置上放到头的右边一点（你可以微调这两个偏移）
    var sx = 1.7, sy = 1.2, sz = 1;
    var baseX = -0.1, baseY = -0.08;  // 身体的基础位置（可按效果微调）

    var bodyMat = new Float32Array([
        sx,  0.0, 0.0, 0.0,
        0.0, sy,  0.0, 0.0,
        0.0, 0.0, sz,  0.0,
        baseX + keepX_body, baseY + keepY_body, 0.0, 1.0
    ]);
    // 复用当前的创建/绑定/传输流程
    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(bodyVertices), gl.STATIC_DRAW);
    gl.vertexAttribPointer(vPosition, 4, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(vPosition);
    // 身体颜色：复用头的金黄色
    gl.uniform4f(u_FragColor, colors[0][0], colors[0][1], colors[0][2], colors[0][3]);
    gl.uniformMatrix4fv(u_transMat, false, bodyMat);
    gl.drawArrays(gl.TRIANGLES, 0, bodySegments * 3);
    

// ====== 画鸡脚（左、右）======
// 基础尺寸（可微调）
var legW = 0.018, legH = 0.08;  // 小腿宽/高
var toeLen = 0.04;              // 脚趾长度
var toeW = 0.02;                // 脚趾根部宽度

// 小腿“以原点为上边缘中心”的矩形（两个三角形）
var legVertices = [
  -legW/2, 0.0,    0, 1,   legW/2, 0.0,    0, 1,   legW/2, -legH, 0, 1,
  -legW/2, 0.0,    0, 1,   legW/2, -legH, 0, 1,  -legW/2, -legH, 0, 1
];

// 三个脚趾：中趾向下、左趾向左下、右趾向右下（以原点为脚踝）
function toeTriangles(dirX, dirY) {
  // 画一个等腰三角形（脚趾），顶点朝 (dirX, dirY) 方向
  // 基点在 (0, -legH)（即小腿底部）
  var bx = 0, by = -legH;           // 脚踝基点
  var tipX = bx + dirX * toeLen;
  var tipY = by + dirY * toeLen;
  // 三角形另外两个点：基点左右展开
  return [
    bx - toeW/2, by, 0, 1,
    bx + toeW/2, by, 0, 1,
    tipX, tipY,  0, 1
  ];
}
// 三个方向单位向量（下、左下、右下）
var toesDown  = toeTriangles(0, -1);
var toesLeft  = toeTriangles(-0.866, -0.5);  // ≈ 30° 外撇
var toesRight = toeTriangles(0.866, -0.5);

// 一个通用的小工具：把任意顶点数组画出来（最少改动：每次创建/绑定 buffer）
function drawVertices(vertices, mat, color) {
  var buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  gl.vertexAttribPointer(vPosition, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vPosition);
  gl.uniform4f(u_FragColor, color[0], color[1], color[2], color[3]);
  gl.uniformMatrix4fv(u_transMat, false, mat);
  gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 4);
}

// 左/右脚的“基础摆放位置”（相对整个画面，可微调）
var baseXL = -0.16, baseYL = -0.2;   // 左脚基准
var baseXR = -0.02, baseYR = -0.2;   // 右脚基准

// 两条腿：用单位矩阵 + 平移（也可在对角线做缩放微调粗细/长度）
function makeMat(tx, ty) {
  return new Float32Array([
    1,0,0,0,
    0,1,0,0,
    0,0,1,0,
    tx, ty, 0, 1
  ]);
}

// === 左脚 ===
var leftMat = makeMat(baseXL + keepX_footL, baseYL + keepY_footL);
// 小腿
drawVertices(legVertices, leftMat, colors[3]);
// 三根脚趾（使用相同的 mat，把 toe 顶点画三次）
drawVertices(toesDown,  leftMat, colors[3]);
drawVertices(toesLeft,  leftMat, colors[3]);
drawVertices(toesRight, leftMat, colors[3]);

// === 右脚 ===
var rightMat = makeMat(baseXR + keepX_footR, baseYR + keepY_footR);
// 小腿
drawVertices(legVertices, rightMat, colors[3]);
// 三根脚趾
drawVertices(toesDown,  rightMat, colors[3]);
drawVertices(toesLeft,  rightMat, colors[3]);
drawVertices(toesRight, rightMat, colors[3]);

	window.requestAnimFrame(render);
    }