import os
import random
from datetime import datetime

from django.core.files.base import ContentFile


def main():
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "BE_django.settings")
    import django

    django.setup()

    from PIL import Image, ImageDraw, ImageFont
    from accounts.models import User, UserSetting
    from farms.models import Farm, Sector, Plant, PlantPhoto

    # Clear existing data
    PlantPhoto.objects.all().delete()
    Plant.objects.all().delete()
    Sector.objects.all().delete()
    Farm.objects.all().delete()
    UserSetting.objects.all().delete()
    User.objects.all().delete()

    # Users
    admin = User.objects.create_superuser(
        email="admin@meerusfarm.com",
        password="Admin1234!",
        name="Admin",
        phone="01000000000",
    )
    user1 = User.objects.create_user(
        email="user1@meerusfarm.com",
        password="User1234!",
        name="User One",
        phone="01011111111",
    )
    user2 = User.objects.create_user(
        email="user2@meerusfarm.com",
        password="User1234!",
        name="User Two",
        phone="01022222222",
    )

    for u in (admin, user1, user2):
        UserSetting.objects.create(user=u)

    farms_spec = [
        (user1, "Farm A", "Seoul 101", 3, 4),
        (user1, "Farm B", "Busan 22", 4, 2),
        (user2, "Farm C", "Incheon 7", 2, 5),
        (user2, "Farm D", "Daegu 9", 5, 3),
    ]

    def rand_npk():
        n = round(random.uniform(20, 50), 1)
        p = round(random.uniform(10, 30), 1)
        k = round(random.uniform(20, 40), 1)
        return {"N": n, "P": p, "K": k}

    def rand_env():
        return {
            "temp": round(random.uniform(18, 28), 1),
            "humid": round(random.uniform(40, 75), 1),
            "ph": round(random.uniform(5.5, 7.5), 2),
            "illum": random.randint(300, 900),
            "pest": round(random.uniform(0, 40), 1),
        }

    def make_image(label, size=(640, 420)):
        img = Image.new("RGB", size, (random.randint(120, 220), random.randint(120, 220), random.randint(120, 220)))
        draw = ImageDraw.Draw(img)
        text = f"{label}\n{datetime.now().strftime('%Y-%m-%d %H:%M')}"
        draw.rectangle([20, 20, size[0] - 20, size[1] - 20], outline=(30, 30, 30), width=3)
        try:
            font = ImageFont.truetype("arial.ttf", 28)
        except Exception:
            font = ImageFont.load_default()
        draw.text((30, 30), text, fill=(20, 20, 20), font=font)
        buf = ContentFile(b"")
        img.save(buf, format="PNG")
        return buf

    for user, name, address, rows, cols in farms_spec:
        env = rand_env()
        farm = Farm.objects.create(
            user=user,
            name=name,
            address=address,
            row=rows,
            column=cols,
            floors=1,
            total_temperature=env["temp"],
            total_humidity=env["humid"],
            pH=env["ph"],
            illumination=env["illum"],
            pest=env["pest"],
            NPK=rand_npk(),
        )

        sectors = []
        for r in range(rows):
            for c in range(cols):
                s_env = rand_env()
                sector = Sector.objects.create(
                    farm=farm,
                    name=f"{chr(65 + r)}{c + 1}",
                    row=r + 1,
                    col=c + 1,
                    soil_temperature=round(random.uniform(15, 25), 1),
                    soil_humidity=round(random.uniform(30, 70), 1),
                    soil_ph=round(random.uniform(5.5, 7.5), 2),
                    soil_npk=rand_npk(),
                    pest=s_env["pest"],
                    illumination=s_env["illum"],
                    temperature=s_env["temp"],
                    humidity=s_env["humid"],
                )
                sectors.append(sector)

                # 5 plants per sector (keep default sensor values)
                plants = [Plant.objects.create(sector=sector) for _ in range(5)]

                # 2 gallery images per sector
                for i in range(2):
                    img_file = make_image(f"{farm.name} {sector.name} #{i+1}")
                    photo = PlantPhoto(sector=sector, plant=plants[0])
                    photo.image.save(f"{farm.id}_{sector.id}_{i+1}.png", img_file, save=True)


if __name__ == "__main__":
    main()
