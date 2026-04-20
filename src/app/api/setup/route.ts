import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const SETUP_SECRET = process.env.SETUP_SECRET;

const hookahs = [
  { order: 1,  name: "Hoob Go Pro",                       image: "https://res.cloudinary.com/dbklwzbms/image/upload/f_auto,q_auto/IMG_3041_knboui" },
  { order: 2,  name: "Ocean Kaif",                        image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776700743/IMG_3042_iczdge.jpg" },
  { order: 3,  name: "MattPear Classic №1",               image: "https://res.cloudinary.com/dbklwzbms/image/upload/f_auto,q_auto/IMG_3039_wlirvy" },
  { order: 4,  name: "MattPear Classic №2",               image: "https://res.cloudinary.com/dbklwzbms/image/upload/f_auto,q_auto/IMG_3039_wlirvy" },
  { order: 5,  name: "Dsh Exclusive Obsidian Black",      image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776699682/IMG_3043_k6lsrd.jpg" },
  { order: 6,  name: "UNION Fibonacci Skeleton",          image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776699696/IMG_3048_qynlsx.jpg" },
  { order: 7,  name: "Hoob Apex Mini",                    image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776699698/IMG_3046_bhjxnz.jpg" },
  { order: 8,  name: "Hoob Mars Pro Mini Marine Blue №1", image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776699698/IMG_3045_yinh8j.jpg" },
  { order: 9,  name: "Hoob Mars Pro Mini Marine Blue №2", image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776699698/IMG_3045_yinh8j.jpg" },
  { order: 10, name: "MattPear Mini Rockstar",            image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776699707/IMG_3044_miof7k.jpg" },
  { order: 11, name: "Hoob Mars Pro Mini Wine Red",       image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776700615/IMG_3052_bs6vya.jpg" },
  { order: 12, name: "НаГрани модель 1",                  image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776700617/IMG_3050_ws1rlt.jpg" },
  { order: 13, name: "Hoob Go On Gold #1",                image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776700660/IMG_3047_xsx4kf.jpg" },
  { order: 14, name: "Hoob Go On Gold #2",                image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776700660/IMG_3047_xsx4kf.jpg" },
  { order: 15, name: "Wookah Teak",                       image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776701515/IMG_3055_gtipku.jpg" },
  { order: 16, name: "Hoob Mars Pro",                     image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776701519/IMG_3056_mbeunc.jpg" },
  { order: 17, name: "MattPear Simple M",                 image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776701521/IMG_3057_njm5lf.jpg" },
  { order: 18, name: "Hoob Mars Pro Mini Black",          image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776701522/IMG_3058_szrh0a.jpg" },
  { order: 19, name: "UNION Fibonacci акрил синий",       image: "https://res.cloudinary.com/dbklwzbms/image/upload/q_auto/f_auto/v1776701552/IMG_3053_km0ien.jpg" },
];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");

  if (!SETUP_SECRET || secret !== SETUP_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.session.deleteMany();
  await prisma.device.deleteMany();

  for (const h of hookahs) {
    await prisma.device.create({
      data: { name: `Кальян №${h.order}`, hookahModel: h.name, image: h.image },
    });
  }

  return NextResponse.json({ ok: true, created: hookahs.length });
}
