from django.urls import path

from . import views

urlpatterns = [
    path('content/', views.public_content, name='public-content'),
    path('auth/csrf/', views.csrf_token, name='csrf'),
    path('auth/session/', views.session_status, name='session'),
    path('auth/login/', views.login_view, name='login'),
    path('auth/logout/', views.logout_view, name='logout'),
    path('admin/content/', views.admin_content, name='admin-content'),
]
