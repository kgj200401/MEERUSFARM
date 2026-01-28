from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.db.models import Q
from django.shortcuts import get_object_or_404

from .models import FAQ


class FaqCategoryListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, categoryname: str):
        qs = FAQ.objects.filter(category=categoryname).order_by("-created_at")
        q = request.query_params.get("q")
        if q:
            qs = qs.filter(Q(question__icontains=q) | Q(answer__icontains=q))

        page = int(request.query_params.get("page") or 1)
        size = int(request.query_params.get("size") or 20)
        offset = (page - 1) * size
        total = qs.count()
        items = qs[offset:offset + size]

        if total == 0:
            return Response({"error": "Category not found"}, status=status.HTTP_404_NOT_FOUND)

        return Response(
            {
                "category": categoryname,
                "faqs": [
                    {
                        "faqId": f.id,
                        "question": f.question,
                        "hits": f.hits,
                        "createdAt": f.created_at,
                    }
                    for f in items
                ],
                "page": page,
                "size": size,
                "total": total,
            },
            status=status.HTTP_200_OK,
        )


class FaqDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, faq_id: int):
        faq = get_object_or_404(FAQ, id=faq_id)
        faq.hits += 1
        faq.save(update_fields=["hits"])
        return Response(
            {
                "faqId": faq.id,
                "category": faq.category,
                "question": faq.question,
                "answer": faq.answer,
                "hits": faq.hits,
                "createdAt": faq.created_at,
                "updatedAt": faq.updated_at,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request, faq_id: int):
        if not request.user.is_authenticated:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        faq = get_object_or_404(FAQ, id=faq_id)
        data = request.data or {}
        if "category" in data:
            faq.category = data.get("category")
        if "question" in data:
            faq.question = data.get("question")
        if "answer" in data:
            faq.answer = data.get("answer")
        faq.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)
