

const canvas = document.getElementById("glCanvas"); //getting the canvas from html
const gl = canvas.getContext("webgl");  //asks the browser for a webgl rendering context 

if(!gl) {
    alert ("webgl not supported on this browser");  //checks is webgl is working or else throw and error 
}

//setting clear color to black , fully opaque 
gl.clearColor(0.0,0.0,0.0,1.0);
gl.enable(gl.DEPTH_TEST); // make sures closer objects appear in front and prevents far objects from drawing over near ones

gl.depthFunc(gl.LEQUAL);  // this tells webgl how to compare depth values 
// gl.LEQUAL means draw a pixel if it is closer OR equal to the previous one

gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);  //this does two things 
//1) clears the color buffer ie fills background with black
//2) clears the depth buffer-> resets depth info




//now we have to define the pyramid geometry 

//pyramid vertices(x,y,z)

const vertices = new Float32Array([
    -1, 0, -1,   // 0: bottom-left
     1, 0, -1,   // 1: bottom-right
     1, 0,  1,   // 2: top-right
    -1, 0,  1,   // 3: top-left
    // Pyramid tip
     0, 1.5, 0   // 4: top
]);


//color per vertex (r,g,b)
const colors =new Float32Array([
    1, 0, 0,  // base vertex 0 - red
    0, 1, 0,  // base vertex 1 - green
    0, 0, 1,  // base vertex 2 - blue
    1, 1, 0,  // base vertex 3 - yellow
    1, 0, 1   // tip vertex 4 - magenta
]);


//indices to draw the pyramid using triangles
const indices =  new Uint16Array([
    // Base
    0, 1, 2, // traingles cannot be made squares directly we need 2 triangles to form square for the base
    0, 2, 3,
    // Sides
    0, 1, 4,  //front side
    1, 2, 4,  //right side
    2, 3, 4,  //back side
    3, 0, 4   //left side
]);


//writing vertex shader and fragment shaders 
const vsSource=`
attribute vec3 aPosition;
attribute vec3 aColor;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
varying vec3 vColor;
void main(){
gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
vColor = aColor;
}
`;

// Fragment shader program
const fsSource = `
precision mediump float;
varying vec3 vColor;
void main() {
    gl_FragColor = vec4(vColor, 1.0);
}
`;

//initialize buffers 
function createBuffer(data, type = gl.ARRAY_BUFFER) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(type, buffer);
    gl.bufferData(type, data, gl.STATIC_DRAW);
    return buffer;
}

const vertexBuffer = createBuffer(vertices);
const colorBuffer = createBuffer(colors);
const indexBuffer = createBuffer(indices, gl.ELEMENT_ARRAY_BUFFER);


// compile shaders and create program
function compileShader(src, type) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        return null;
    }
    return shader;
}

const vertexShader = compileShader(vsSource, gl.VERTEX_SHADER);
const fragmentShader = compileShader(fsSource, gl.FRAGMENT_SHADER);

const shaderProgram = gl.createProgram();
gl.attachShader(shaderProgram, vertexShader);
gl.attachShader(shaderProgram, fragmentShader);
gl.linkProgram(shaderProgram);

if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(shaderProgram));
}

gl.useProgram(shaderProgram);



//set up attributes and uniforms
const aPosition = gl.getAttribLocation(shaderProgram, "aPosition");
gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
gl.enableVertexAttribArray(aPosition);

const aColor = gl.getAttribLocation(shaderProgram, "aColor");
gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 0, 0);
gl.enableVertexAttribArray(aColor);

const uModelViewMatrix = gl.getUniformLocation(shaderProgram, "uModelViewMatrix");
const uProjectionMatrix = gl.getUniformLocation(shaderProgram, "uProjectionMatrix");


//create transdormation matrices
function getProjectionMatrix(angle, aspect, near, far) {
    const f = 1.0 / Math.tan(angle / 2);
    return [
        f/aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far+near)/(near-far), -1,
        0, 0, (2*far*near)/(near-far), 0
    ];
}

let rotationAngle = 0;

function getModelViewMatrix() {
    const c = Math.cos(rotationAngle);
    const s = Math.sin(rotationAngle);
    // Simple rotation around Y-axis
    return [
        c, 0, s, 0,
        0, 1, 0, 0,
       -s, 0, c, 0,
        0, 0, -6, 1  // move pyramid backward
    ];
}


// finally animate the scene 

function drawScene() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Update rotation
    rotationAngle += 0.01;

    // Set matrices
    const aspect = canvas.clientWidth / canvas.clientHeight;
    gl.uniformMatrix4fv(uProjectionMatrix, false, new Float32Array(getProjectionMatrix(Math.PI/4, aspect, 0.1, 100)));
    gl.uniformMatrix4fv(uModelViewMatrix, false, new Float32Array(getModelViewMatrix()));

    // Draw the pyramid
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

    requestAnimationFrame(drawScene);
}

drawScene();
