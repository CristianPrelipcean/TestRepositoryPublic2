// HOMAG Digital
// Create: 2026-11-18
// By Ludwig Weber
// Purpose: Schuon_C2S

// Description:
// Build the panel wood frame graphics from the resolved front configuration.

// Revisions:
// 2026-11-26 | Ludwig Weber | Keep edge grain independent of broad-face grain.
// 2026-11-24 | Ludwig Weber | Leave geometric configuration checks to the frontend.
// 2026-11-18 | Ludwig Weber | Add the geometry and technical front carrier.

type Role = "Left" | "Right" | "Top" | "Btm" | "Filling" | "BeadLeft" | "BeadRight" | "BeadTop" | "BeadBtm";
type Part = {
  Role: Role; X: number; Y: number; Z: number;
  Width: number; Height: number; Thickness: number; Material: string;
  Rotation: number; Path: string; Axis: "x" | "y" | "z";
};
type Snapshot = {
  SchemaVersion: number; IsComplete: boolean; Width: number; Height: number; Thickness: number;
  FrameWidthHor: number; FrameWidthVert: number; FillingThickness: number;
  EdgeJointType: string; FrameType: string; Fixing: string; Grain: string;
  Edges: string[]; BackMaterial: string; Parts: Part[];
};

//======================================================================
// Validate the full snapshot before creating any part
//======================================================================
try {
  const json = this.mod_Information[0];
  if (!json) throw new Error("Missing panel wood frame snapshot.");
  const r: Snapshot = JSON.parse(json);
  const baseRoles = ["Left", "Right", "Top", "Btm", "Filling"];
  const beadRoles = ["BeadLeft", "BeadRight", "BeadTop", "BeadBtm"];
  const roles = r?.Fixing === "RebateBead" ? baseRoles.concat(beadRoles) : baseRoles;
  if (r?.SchemaVersion !== 1 || r.IsComplete !== true
    || !["Groove", "RebateBead"].includes(r.Fixing)
    || !["HeightCoveredWidth", "WidthCoveredHeight", "Mitre"].includes(r.FrameType)
    || ![r.Width, r.Height, r.Thickness, r.FrameWidthHor, r.FrameWidthVert, r.FillingThickness].every(value => Number.isFinite(value))
    || ![r.EdgeJointType, r.Grain, r.BackMaterial].every(value => typeof value === "string" && value.length > 0)
    || !Array.isArray(r.Edges) || r.Edges.length !== 4 || !r.Edges.every(value => typeof value === "string" && value.length > 0)
    || !Array.isArray(r.Parts) || r.Parts.length !== roles.length) {
    throw new Error("Invalid panel wood frame snapshot.");
  }
  const seen = new Set<string>();
  for (const d of r.Parts) {
    if (!d || !roles.includes(d.Role) || seen.has(d.Role)
      || ![d.X, d.Y, d.Z].every(value => Number.isFinite(value))
      || ![d.Width, d.Height, d.Thickness].every(value => Number.isFinite(value))
      || typeof d.Material !== "string" || !d.Material || typeof d.Path !== "string"
      || !["x", "y", "z"].includes(d.Axis) || ![0, 90].includes(d.Rotation)) {
      throw new Error("Invalid panel wood frame part geometry.");
    }
    seen.add(d.Role);
  }

  //======================================================================
  // Create the assembled front carrier and its outside edge data
  //======================================================================
  const front = this.addpart_PanelWoodFrame(0, 0, 0, r.Width, r.Height, r.Thickness);
  front.pa_EdgeJointType = r.EdgeJointType;
  front.pa_PanelWoodFrameType = r.FrameType;
  front.pa_FramePartsWidthHor = r.FrameWidthHor;
  front.pa_FramePartsWidthVert = r.FrameWidthVert;
  front.pa_FrameFillingThk = r.FillingThickness;
  front.pa_GrainDirection = r.Grain;
  const outerFaces = [FaceKey.Top, FaceKey.Bottom, FaceKey.Left, FaceKey.Right];
  for (let index = 0; index < outerFaces.length; index++) {
    front.addFaceMaterial(r.Edges[index], outerFaces[index], 0, 0, 0, 1, 1);
  }

  //======================================================================
  // Build the visible physical parts
  //======================================================================
  for (const d of r.Parts) {
    const part =
      d.Role === "Left" ? this.addpart_PanelWoodFrameLeft(d.X, d.Y, d.Z, d.Width, d.Height, d.Thickness) :
      d.Role === "Right" ? this.addpart_PanelWoodFrameRight(d.X, d.Y, d.Z, d.Width, d.Height, d.Thickness) :
      d.Role === "Top" ? this.addpart_PanelWoodFrameTop(d.X, d.Y, d.Z, d.Width, d.Height, d.Thickness) :
      d.Role === "Btm" ? this.addpart_PanelWoodFrameBtm(d.X, d.Y, d.Z, d.Width, d.Height, d.Thickness) :
      d.Role === "Filling" ? this.addpart_PanelWoodFrameFilling(d.X, d.Y, d.Z, d.Width, d.Height, d.Thickness) :
      d.Role === "BeadLeft" ? this.addpart_PanelWoodFrameBeadLeft(d.X, d.Y, d.Z, d.Width, d.Height, d.Thickness) :
      d.Role === "BeadRight" ? this.addpart_PanelWoodFrameBeadRight(d.X, d.Y, d.Z, d.Width, d.Height, d.Thickness) :
      d.Role === "BeadTop" ? this.addpart_PanelWoodFrameBeadTop(d.X, d.Y, d.Z, d.Width, d.Height, d.Thickness) :
      this.addpart_PanelWoodFrameBeadBtm(d.X, d.Y, d.Z, d.Width, d.Height, d.Thickness);
    if (d.Path) part.extrude('<svg><path d="' + d.Path + '"></path></svg>', d.Axis);
    const caps = d.Axis === "x" ? [FaceKey.Left, FaceKey.Right]
      : d.Axis === "y" ? [FaceKey.Front, FaceKey.Back] : [FaceKey.Top, FaceKey.Bottom];
    const faces = d.Path ? [...caps, FaceKey.Side]
      : [FaceKey.Left, FaceKey.Right, FaceKey.Front, FaceKey.Back, FaceKey.Top, FaceKey.Bottom];
    for (const face of faces) {
      const backFace = d.Path ? d.Axis === "z" && face === FaceKey.Top : face === FaceKey.Back;
      const color = backFace && baseRoles.slice(0, 4).includes(d.Role) ? r.BackMaterial : d.Material;
      const followsCalculatedGrain = d.Path
        ? face !== FaceKey.Side : face === FaceKey.Front || face === FaceKey.Back;
      const lengthwiseEdgeRotation = !d.Path && (face === FaceKey.Left || face === FaceKey.Right) ? 90 : 0;
      const faceRotation = followsCalculatedGrain ? d.Rotation : lengthwiseEdgeRotation;
      part.addFaceMaterial(color, face, faceRotation, 0, 0, 1, 1);
    }
  }
} catch (error: unknown) {
  logError(error instanceof Error ? error.message : String(error));
}
