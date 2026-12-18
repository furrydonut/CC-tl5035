It was pretty tricky to get the 3D element into p5.js. I did some research before starting the project and noticed there weren't many 3D stuff in p5.js. Since I wasn't doing the craziest thing with 3D, I decided to see it through. The import of model and image was quite straightforward like it does for image and sound. But placing them in the right place in 3D was the hard part and I do feel like I wasted a lot of time on it. Now that it's finished, I had an idea where I could generate the model at the position of my mouse when I click. Or maybe creating a 3D space with correct coordination X,Y,Z labels and a grid at the origin (0,0,0) would be helpful before jump starting a whole 3D scene. I'll keep this in mind.

One thing I then realized is that the video feed and the table are 2D layers. The fixed camera and the light affects all the elements, so they had to be exclude using resetMatrix() to reset the transformation for the camera and noLights() for the table. For some reason the reset transformation was not working, so the video was also zoomed in with the camera.

![In 3D space](./assets/3Dspace.png)

The bunny will explode after eating 4 consecutive pancakes. I adjust the percentga of pancake to show up to make it easier to achieve this effect. In case bunny beats the odd, here's a gif of the bunny explosion:
![Bunny explodes](./assets/BunnyExplosion.gif)


# 01_loading_images

## Getting Started

Open `index.html` in your web browser and start editing `sketch.js`.

## Running Locally

For projects with media files, use a local server:

```bash
# Using Python
python -m http.server 8000

# Using Node.js
npx http-server

# Using VS Code Live Server extension
# Right-click index.html -> "Open with Live Server"
```

## Resources

- [p5.js 2.0](https://beta.p5js.org/)
- [p5.js Reference](https://p5js.org/reference/)
